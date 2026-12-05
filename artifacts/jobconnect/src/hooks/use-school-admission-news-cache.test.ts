import assert from "node:assert/strict";
import test from "node:test";
import { QueryClient, QueryObserver } from "@tanstack/react-query";
import {
  evictDeniedAdmissionNewsList,
  evictPrincipalAdmissionNews,
  schoolAdmissionNewsListKey,
} from "./school-admission-news-cache.ts";

test("principal eviction prevents cached private rows from resurfacing on A → B → A", () => {
  const client = new QueryClient();
  const keyA = schoolAdmissionNewsListKey("user_A", 72);
  const keyB = schoolAdmissionNewsListKey("user_B", 72);
  const privateRowsA = { records: [{ id: "private-A" }] };
  const privateRowsB = { records: [{ id: "private-B" }] };
  client.setQueryData(keyA, privateRowsA);
  client.setQueryData(keyB, privateRowsB);
  const observerA = new QueryObserver(client, { queryKey: keyA, queryFn: async () => privateRowsA, enabled: false });
  const unsubscribeA = observerA.subscribe(() => {});

  // Switching A → B evicts only A's namespaced admission-news query.
  evictPrincipalAdmissionNews(client, "user_A");
  assert.equal(client.getQueryData(keyA), undefined);
  assert.equal(observerA.getCurrentResult().data, undefined);
  assert.deepEqual(client.getQueryData(keyB), privateRowsB);

  // Returning B → A must require a new successful GET, not recover the old cache.
  evictPrincipalAdmissionNews(client, "user_B");
  assert.equal(client.getQueryData(keyA), undefined);
  assert.equal(client.getQueryCache().find({ queryKey: keyA, exact: true }), undefined);
  unsubscribeA();
  client.clear();
});

test("a successful private GET followed by 403 evicts the retained rows", () => {
  const client = new QueryClient();
  const key = schoolAdmissionNewsListKey("user_A", 72);
  const previousRows = { records: [{ id: "previously-authorized-row" }] };
  client.setQueryData(key, previousRows);
  const observer = new QueryObserver(client, { queryKey: key, queryFn: async () => previousRows, enabled: false });
  const unsubscribe = observer.subscribe(() => {});

  // This is the cache action shared by the hook's terminal GET/mutation denial path.
  evictDeniedAdmissionNewsList(client, "user_A", 72);
  assert.equal(client.getQueryData(key), undefined);
  assert.equal(client.getQueryCache().find({ queryKey: key, exact: true }), undefined);
  assert.equal(observer.getCurrentResult().data, undefined);
  unsubscribe();
  client.clear();
});