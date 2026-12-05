export type CareerSection = "self" | "industry" | "major" | "roadmap" | "opportunity";

export type CareerSectionInfo = {
  readonly id: CareerSection;
  readonly label: string;
  readonly path: string;
  readonly description: string;
};

export const CAREER_SECTIONS = deepFreeze([
  { id: "self", label: "Hiểu bản thân", path: "/dinh-huong/ban-than", description: "Sở thích, giá trị và cách bạn học hỏi, làm việc." },
  { id: "industry", label: "Khám phá ngành nghề", path: "/dinh-huong/nganh-nghe", description: "Tìm hiểu lĩnh vực, công việc và môi trường nghề nghiệp." },
  { id: "major", label: "Chọn ngành học", path: "/dinh-huong/chon-nganh", description: "Kết nối điều bạn quan tâm với lựa chọn học tập." },
  { id: "roadmap", label: "Lộ trình nghề nghiệp", path: "/dinh-huong/lo-trinh", description: "Chia mục tiêu dài hạn thành những bước có thể thử." },
  { id: "opportunity", label: "Cơ hội trải nghiệm", path: "/dinh-huong/co-hoi", description: "Chuẩn bị cho hoạt động, dự án và trải nghiệm ban đầu." },
] as const satisfies readonly CareerSectionInfo[]);

export type CareerArticleKind = "self-discovery" | "industry-guide" | "major-guide" | "career-path";

export type CareerLibraryArticle = {
  readonly id: string;
  readonly slug: string;
  readonly title: string;
  readonly summary: string;
  readonly body: string;
  readonly section: CareerSection;
  readonly audience: string;
  readonly readingMinutes: number;
  readonly tags: readonly string[];
  readonly kind: CareerArticleKind;
  readonly metadata: Readonly<Record<string, string>>;
  readonly sourceUrl: string;
};

type CareerLibraryArticleSeed = Omit<CareerLibraryArticle, "kind" | "metadata">;

const curatedReferences: CareerLibraryArticleSeed[] = [
  {
    id: "self-strengths",
    slug: "nhan-ra-diem-manh-qua-viec-da-lam",
    title: "Nhận ra điểm mạnh qua những việc bạn đã làm",
    summary: "Nhìn lại trải nghiệm cụ thể để nhận biết năng lực đang hình thành, thay vì chỉ chọn một tính từ về bản thân.",
    body: "Hãy nhớ lại ba việc gần đây bạn thấy có ý nghĩa: hoàn thành một bài tập khó, giúp nhóm thống nhất ý kiến, chăm sóc một thành viên trong gia đình, hay tự học một kỹ năng. Ghi lại tình huống, việc bạn đã làm và điều thay đổi sau đó. Điểm mạnh thường hiện ra qua hành động lặp lại, không nhất thiết là thành tích lớn.\n\nThử hỏi người từng làm việc cùng bạn: “Khi nào bạn thấy mình đóng góp rõ nhất?” So sánh câu trả lời với ghi chú của bạn. Chọn một năng lực muốn thử thêm trong tháng này và tìm một nhiệm vụ nhỏ để kiểm chứng. Đây là giả thuyết để khám phá, không phải nhãn cố định cho con người bạn.",
    section: "self", audience: "Học sinh THPT", readingMinutes: 4, tags: ["điểm mạnh", "tự nhận thức", "trải nghiệm"], sourceUrl: "",
  },
  {
    id: "self-values",
    slug: "gia-tri-ca-nhan-trong-lua-chon-nghe",
    title: "Giá trị cá nhân trong lựa chọn nghề",
    summary: "Phân biệt điều mình coi trọng với kỳ vọng từ người khác trước khi cân nhắc con đường học tập.",
    body: "Một người có thể coi trọng sự ổn định, người khác cần không gian sáng tạo hoặc cảm giác đóng góp cho cộng đồng. Không có danh sách giá trị nào đúng cho tất cả. Hãy chọn năm điều quan trọng với bạn, sau đó rút còn ba bằng cách tự hỏi: nếu phải ưu tiên, điều nào khó đánh đổi nhất?\n\nĐối chiếu các giá trị với hoạt động hằng ngày của một nghề, thay vì chỉ nhìn vào tên nghề. Hỏi người trong nghề về cách họ dùng thời gian, điều khiến họ hài lòng và điều họ phải chấp nhận. Giá trị có thể thay đổi theo giai đoạn; mục tiêu là hiểu lựa chọn nào phù hợp với ưu tiên hiện tại của bạn.",
    section: "self", audience: "Học sinh THPT và gia đình", readingMinutes: 4, tags: ["giá trị", "ra quyết định", "gia đình"], sourceUrl: "",
  },
  {
    id: "self-curiosity",
    slug: "bien-su-to-mo-thanh-cau-hoi-kham-pha",
    title: "Biến sự tò mò thành câu hỏi khám phá",
    summary: "Dùng những chủ đề khiến bạn muốn tìm hiểu sâu để mở đầu hành trình hướng nghiệp.",
    body: "Ghi lại những chủ đề bạn tự tìm hiểu dù không có bài kiểm tra hay yêu cầu nào. Với mỗi chủ đề, hãy hỏi: phần nào làm mình tò mò, mình thích đọc, quan sát, thử nghiệm hay giải thích nó cho người khác? Một chủ đề có thể dẫn tới nhiều vai trò khác nhau.\n\nChọn một câu hỏi nhỏ có thể trả lời trong tuần, chẳng hạn tìm hiểu một quy trình, phỏng vấn người có trải nghiệm hoặc thử một hoạt động nhập môn. Sau đó ghi lại điều bất ngờ và câu hỏi mới. Sự tò mò giúp bạn mở nhiều cánh cửa; nó chưa cần trở thành quyết định ngành học ngay lập tức.",
    section: "self", audience: "Học sinh THPT", readingMinutes: 3, tags: ["tò mò", "sở thích", "tự học"], sourceUrl: "",
  },
  {
    id: "self-learning-style",
    slug: "cach-hoc-va-cach-lam-viec-phu-hop",
    title: "Cách học và cách làm việc phù hợp với bạn",
    summary: "Quan sát điều kiện giúp bạn tập trung và học tốt để hiểu môi trường nào có thể hỗ trợ mình.",
    body: "Có người bắt đầu tốt khi được hướng dẫn rõ ràng; có người cần thời gian tự thử trước. Một số bạn thích trao đổi nhóm, số khác cần khoảng lặng để suy nghĩ. Đây là những sở thích về cách làm việc, không phải giới hạn về khả năng.\n\nTrong hai tuần, ghi lại lúc bạn tập trung tốt: nhiệm vụ là gì, làm cùng ai, có bao nhiêu hướng dẫn và thời gian ra sao. Sau đó thử thay đổi một yếu tố trong bài tập tiếp theo. Khi tìm hiểu nghề, hãy hỏi về cách nhóm phối hợp và mức độ tự chủ. Nhiều môi trường khác nhau tồn tại trong cùng một ngành.",
    section: "self", audience: "Học sinh THPT", readingMinutes: 4, tags: ["phương pháp học", "môi trường", "tự quan sát"], sourceUrl: "",
  },
  {
    id: "self-feedback",
    slug: "dung-phan-hoi-de-hieu-minh-tot-hon",
    title: "Dùng phản hồi để hiểu mình tốt hơn",
    summary: "Tiếp nhận góp ý cụ thể mà không biến một nhận xét đơn lẻ thành kết luận về năng lực.",
    body: "Phản hồi hữu ích mô tả một hành vi trong một tình huống cụ thể. Khi nhận góp ý, hãy hỏi người nói ví dụ nào khiến họ đưa ra nhận xét đó và lần tới bạn có thể thử điều gì. Một lời khen chung chung cũng có thể mở thành câu hỏi: phần nào trong cách làm của bạn đã giúp ích?\n\nTìm điểm lặp lại từ nhiều nguồn đáng tin cậy, đồng thời nhớ rằng mỗi người chỉ quan sát bạn trong một bối cảnh. Chọn một góp ý có thể hành động được để thử trong nhiệm vụ tiếp theo. Hướng nghiệp là quá trình thu thập bằng chứng về bản thân, không phải cuộc thi tìm một phán xét cuối cùng.",
    section: "self", audience: "Học sinh THPT và người đồng hành", readingMinutes: 4, tags: ["phản hồi", "phát triển", "tự tin"], sourceUrl: "",
  },
  {
    id: "self-small-experiments",
    slug: "thu-nghiem-nho-truoc-khi-chot-huong-di",
    title: "Thử nghiệm nhỏ trước khi chốt hướng đi",
    summary: "Giảm áp lực phải biết chắc tương lai bằng những trải nghiệm ngắn, an toàn và có câu hỏi rõ ràng.",
    body: "Khi một lựa chọn còn mơ hồ, hãy thiết kế một thử nghiệm nhỏ thay vì buộc mình phải quyết định ngay. Bạn có thể xem một buổi giới thiệu chuyên môn, hoàn thành một bài tập nhập môn, tham gia dự án của trường hoặc trò chuyện với người đang học lĩnh vực đó.\n\nTrước khi bắt đầu, viết ra điều bạn muốn kiểm chứng. Sau hoạt động, ghi lại điều mình thích, điều khó và điều muốn tìm hiểu thêm. Một trải nghiệm không thể đại diện cho toàn bộ nghề nghiệp, nhưng có thể giúp bạn biết bước kế tiếp nên là gì. Hãy ưu tiên hoạt động phù hợp thời gian, điều kiện và sự an toàn của mình.",
    section: "self", audience: "Học sinh THPT", readingMinutes: 4, tags: ["thử nghiệm", "trải nghiệm", "ra quyết định"], sourceUrl: "",
  },
  {
    id: "industry-workday",
    slug: "hoi-gi-ve-mot-ngay-lam-viec",
    title: "Nên hỏi gì về một ngày làm việc?",
    summary: "Tìm hiểu công việc qua lịch sinh hoạt thật, thay vì chỉ dựa vào tên gọi hoặc hình ảnh nổi bật.",
    body: "Khi trò chuyện với người đi làm, hãy hỏi họ thường bắt đầu ngày bằng việc gì, nhiệm vụ nào chiếm nhiều thời gian, họ phối hợp với ai và sản phẩm cuối cùng là gì. Những câu hỏi này giúp bạn hình dung công việc thường nhật thay vì chỉ nghe về một dự án đặc biệt.\n\nBạn cũng có thể hỏi điều gì khiến công việc khó, kỹ năng nào họ đang rèn và người mới thường cần hỗ trợ ra sao. Hãy xin phép trước khi ghi chép hoặc chia sẻ câu chuyện. Một cuộc trò chuyện không đại diện cho cả ngành, vì vậy nếu có thể hãy nghe nhiều góc nhìn từ các vai trò và tổ chức khác nhau.",
    section: "industry", audience: "Học sinh THPT và sinh viên", readingMinutes: 4, tags: ["tìm hiểu nghề", "phỏng vấn", "công việc"], sourceUrl: "",
  },
  {
    id: "industry-team",
    slug: "doc-hieu-vai-tro-trong-mot-nhom-nghe",
    title: "Đọc hiểu các vai trò trong một nhóm nghề",
    summary: "Một sản phẩm thường là kết quả của nhiều chuyên môn phối hợp, không chỉ một chức danh.",
    body: "Hãy chọn một sản phẩm quen thuộc như ứng dụng, sự kiện cộng đồng hoặc một chiến dịch truyền thông. Tìm hiểu ai nghiên cứu nhu cầu, ai lên kế hoạch, ai thiết kế, ai xây dựng và ai kiểm tra kết quả. Cùng một lĩnh vực có thể có nhiều vai trò khác nhau.\n\nVẽ sơ đồ đơn giản về nhiệm vụ và cách các vai trò trao đổi thông tin. Sau đó đánh dấu công việc nào khiến bạn muốn tìm hiểu thêm. Đừng vội kết luận rằng một vai trò chỉ dành cho một ngành học: kiến thức, kinh nghiệm và dự án thực tế thường kết hợp theo nhiều cách.",
    section: "industry", audience: "Học sinh THPT", readingMinutes: 4, tags: ["vai trò", "làm việc nhóm", "ngành nghề"], sourceUrl: "",
  },
  {
    id: "industry-workplace",
    slug: "moi-truong-lam-viec-khac-nhau",
    title: "Cùng một chuyên môn, nhiều môi trường làm việc",
    summary: "Khám phá khác biệt giữa tổ chức, quy mô nhóm và cách phối hợp trong cùng lĩnh vực.",
    body: "Một người làm chuyên môn có thể làm trong doanh nghiệp, cơ quan công, tổ chức xã hội, nhóm nghiên cứu hoặc tự xây dựng dịch vụ. Nhiệm vụ và nhịp độ công việc thay đổi theo mục tiêu, khách hàng, quy mô và nguồn lực của từng nơi.\n\nKhi tìm hiểu một nghề, hãy hỏi về bối cảnh cụ thể: nhóm lớn hay nhỏ, làm trực tiếp hay từ xa, thường phối hợp với ai và một kết quả tốt được nhận biết thế nào. Đừng chỉ so sánh tên tổ chức; hãy xem môi trường nào tạo cơ hội học hỏi và phù hợp với điều kiện của bạn ở giai đoạn hiện tại.",
    section: "industry", audience: "Học sinh THPT và sinh viên", readingMinutes: 4, tags: ["môi trường", "tổ chức", "ngành nghề"], sourceUrl: "",
  },
  {
    id: "industry-change",
    slug: "nganh-nghe-thay-doi-va-viec-hoc-lien-tuc",
    title: "Ngành nghề thay đổi và việc học liên tục",
    summary: "Tìm hiểu cách người làm nghề cập nhật kiến thức khi công cụ và nhu cầu thay đổi.",
    body: "Nhiều lĩnh vực thay đổi theo công nghệ, nhu cầu xã hội và cách tổ chức công việc. Thay vì cố dự đoán chính xác một nghề sẽ ra sao trong nhiều năm tới, hãy hỏi người trong ngành cách họ nhận ra điều mới và chọn nguồn học đáng tin cậy.\n\nCác nền tảng như đọc tài liệu, đặt câu hỏi, hợp tác và tự đánh giá có thể được dùng trong nhiều bối cảnh. Khi xem một mô tả nghề, phân biệt điều kiện bắt buộc với kỹ năng có thể học thêm. Khả năng thích nghi hình thành qua việc luyện tập từng bước, không đòi hỏi bạn phải biết trước mọi xu hướng.",
    section: "industry", audience: "Học sinh THPT và sinh viên", readingMinutes: 4, tags: ["học tập suốt đời", "kỹ năng", "thay đổi"], sourceUrl: "",
  },
  {
    id: "industry-evidence",
    slug: "kiem-chung-thong-tin-ve-nghe",
    title: "Kiểm chứng thông tin về một nghề",
    summary: "Đối chiếu nhiều nguồn và chú ý ngày cập nhật trước khi dùng thông tin nghề để ra quyết định.",
    body: "Video ngắn, bài đăng cá nhân và mô tả tuyển dụng đều có thể đem lại góc nhìn, nhưng mỗi nguồn chỉ phản ánh một phần. Hãy kiểm tra ai là người cung cấp, họ có trải nghiệm nào, thông tin được cập nhật khi nào và có phân biệt quan điểm với dữ kiện hay không.\n\nĐối chiếu nhiệm vụ, yêu cầu học tập và điều kiện làm việc từ nhiều nguồn khác nhau. Nếu một lời khẳng định nghe quá tuyệt đối, hãy tìm ví dụ trái chiều hoặc hỏi thêm người có trải nghiệm khác. Ghi rõ điều bạn biết, điều chưa chắc và câu hỏi tiếp theo sẽ giúp tránh biến một câu chuyện thành quy luật chung.",
    section: "industry", audience: "Học sinh THPT", readingMinutes: 4, tags: ["kiểm chứng", "nguồn tin", "tìm hiểu nghề"], sourceUrl: "",
  },
  {
    id: "industry-job-description",
    slug: "doc-mo-ta-cong-viec-de-hieu-nhiem-vu",
    title: "Đọc mô tả công việc để hiểu nhiệm vụ",
    summary: "Tách nhiệm vụ, kỹ năng và điều kiện trong tin tuyển dụng để tìm hiểu một lĩnh vực có hệ thống.",
    body: "Mô tả công việc thường trộn lẫn nhiệm vụ hằng ngày, yêu cầu chuyên môn, kỹ năng phối hợp và điều kiện của một vị trí cụ thể. Hãy gạch chân động từ như phân tích, hỗ trợ, thiết kế hoặc trao đổi để hình dung công việc thực tế.\n\nMột tin tuyển dụng không phải bản mô tả cho toàn bộ ngành và yêu cầu có thể khác nhau theo cấp độ kinh nghiệm. So sánh vài tin tương tự, ghi lại điều lặp lại và điều chỉ xuất hiện ở một nơi. Nếu bạn chưa đáp ứng mọi yêu cầu, hãy phân biệt kiến thức nền cần học với kinh nghiệm có thể tích lũy sau này.",
    section: "industry", audience: "Học sinh THPT và sinh viên", readingMinutes: 4, tags: ["mô tả công việc", "kỹ năng", "ngành nghề"], sourceUrl: "",
  },
  {
    id: "major-subjects",
    slug: "ket-noi-mon-hoc-voi-nganh-dao-tao",
    title: "Kết nối môn học với ngành đào tạo",
    summary: "Dùng môn học như manh mối để đặt câu hỏi, không xem một môn yêu thích là câu trả lời duy nhất.",
    body: "Một môn học có thể phát triển nhiều năng lực: đặt giả thuyết, diễn đạt, tính toán, đọc hiểu hoặc quan sát. Hãy chọn một nhiệm vụ bạn thấy cuốn hút và xác định chính xác phần nào khiến bạn quan tâm. Sau đó tìm ngành học có hoạt động tương tự, đồng thời xem ngành ấy còn cần những kiến thức nào khác.\n\nTìm chương trình đào tạo từ nguồn chính thức của cơ sở đào tạo và đọc các học phần theo từng năm. So sánh cách học trong trường với công việc sau này. Môn học yêu thích là điểm bắt đầu để khám phá, không phải lời hứa rằng mọi môn trong ngành đều giống trải nghiệm ở phổ thông.",
    section: "major", audience: "Học sinh THPT", readingMinutes: 4, tags: ["chọn ngành", "môn học", "chương trình đào tạo"], sourceUrl: "",
  },
  {
    id: "major-curriculum",
    slug: "doc-chuong-trinh-dao-tao-co-chu-dich",
    title: "Đọc chương trình đào tạo có chủ đích",
    summary: "Xem cấu trúc học tập, học phần và cơ hội thực hành thay vì chỉ dựa vào tên ngành.",
    body: "Tên một ngành có thể giống nhau nhưng cách tổ chức chương trình giữa các trường khác nhau. Hãy xem mục tiêu đào tạo, nhóm học phần nền tảng, môn chuyên sâu, thực hành, thực tập và điều kiện hoàn thành chương trình. Ghi lại câu hỏi về nội dung bạn chưa hiểu.\n\nĐọc thông tin trên trang chính thức của trường và chú ý năm áp dụng. Nếu so sánh các chương trình, dùng cùng một bộ câu hỏi: mình sẽ học gì, học bằng cách nào, có cơ hội áp dụng ra sao và cần chuẩn bị gì? Một chương trình phù hợp không chỉ là danh sách môn thú vị mà còn là lộ trình bạn có thể theo đuổi.",
    section: "major", audience: "Học sinh THPT và gia đình", readingMinutes: 5, tags: ["chương trình học", "tìm hiểu trường", "chọn ngành"], sourceUrl: "",
  },
  {
    id: "major-compare",
    slug: "so-sanh-nganh-bang-tieu-chi-cua-minh",
    title: "So sánh ngành bằng tiêu chí của chính bạn",
    summary: "Tạo bộ tiêu chí cá nhân để so sánh lựa chọn mà không cần tìm một ngành hoàn hảo.",
    body: "Chọn ba đến năm tiêu chí có ý nghĩa với bạn, chẳng hạn nội dung học, cách học, cơ hội thực hành, điều kiện tài chính hoặc môi trường sống. Gán mức độ quan trọng cho từng tiêu chí trước khi chấm các lựa chọn để tránh thay đổi thang đo theo cảm xúc nhất thời.\n\nGhi nguồn và mức độ chắc chắn của từng thông tin. Nếu chưa biết một điểm, đánh dấu “cần tìm hiểu” thay vì tự điền đáp án. Bảng so sánh không tự đưa ra quyết định thay bạn; nó giúp bạn thấy rõ đánh đổi nào cần trao đổi với gia đình, giáo viên hoặc người tư vấn.",
    section: "major", audience: "Học sinh THPT và gia đình", readingMinutes: 4, tags: ["so sánh", "ra quyết định", "chọn ngành"], sourceUrl: "",
  },
  {
    id: "major-entry",
    slug: "tim-hieu-dieu-kien-xet-tuyen-tu-nguon-chinh-thuc",
    title: "Tìm hiểu điều kiện tuyển sinh từ nguồn chính thức",
    summary: "Kiểm tra đúng trường, ngành, năm và phương thức trước khi sử dụng thông tin tuyển sinh.",
    body: "Thông tin tuyển sinh có thể thay đổi theo trường và từng năm. Khi tra cứu, hãy xác định đúng tên cơ sở đào tạo, mã hoặc tên chương trình, năm tuyển sinh và phương thức xét tuyển. Đọc toàn bộ điều kiện liên quan thay vì chỉ nhìn một con số hoặc tiêu đề tóm tắt.\n\nƯu tiên đề án, thông báo hoặc trang tuyển sinh chính thức của trường và lưu ngày bạn xem. Nếu hai nguồn không khớp, hãy liên hệ đơn vị tuyển sinh để xác nhận. Bài viết này chỉ hướng dẫn cách tìm thông tin; nó không cung cấp điểm chuẩn hay cam kết kết quả tuyển sinh.",
    section: "major", audience: "Học sinh THPT và gia đình", readingMinutes: 4, tags: ["tuyển sinh", "nguồn chính thức", "chọn ngành"], sourceUrl: "",
  },
  {
    id: "major-transferable",
    slug: "ky-nang-co-the-mang-theo-giua-cac-nganh",
    title: "Kỹ năng có thể mang theo giữa các ngành",
    summary: "Nhận diện năng lực chuyển đổi được và cách chứng minh chúng bằng việc đã làm.",
    body: "Viết rõ ràng, làm việc nhóm, tìm kiếm thông tin, quản lý thời gian và xử lý vấn đề có thể hữu ích trong nhiều lĩnh vực. Tuy nhiên, mỗi nghề sử dụng những năng lực ấy theo cách khác nhau. Hãy mô tả một ví dụ thật: bối cảnh, việc bạn chịu trách nhiệm và kết quả bạn quan sát được.\n\nKhi cân nhắc chuyển hướng học tập, so sánh phần nền tảng đã có với kiến thức chuyên môn còn thiếu. Tìm một khóa học, dự án hoặc hoạt động nhỏ để thử khoảng trống đó. Kỹ năng chung giúp bạn bắt đầu, nhưng không thay thế việc học kiến thức chuyên ngành cần thiết.",
    section: "major", audience: "Học sinh THPT và sinh viên", readingMinutes: 4, tags: ["kỹ năng", "chuyển đổi", "học tập"], sourceUrl: "",
  },
  {
    id: "major-budget",
    slug: "lap-ngan-sach-khi-can-nhac-nganh-hoc",
    title: "Lập ngân sách khi cân nhắc ngành học",
    summary: "Tập hợp khoản chi, nguồn hỗ trợ và câu hỏi cần xác minh để trao đổi thực tế với gia đình.",
    body: "Chi phí học tập không chỉ là học phí. Hãy lập danh sách khoản theo kỳ và khoản có thể phát sinh như tài liệu, thiết bị, đi lại, ăn ở hoặc hoạt động thực hành; chỉ ghi số tiền sau khi đối chiếu nguồn chính thức của chương trình và địa phương. Tách khoản đã xác minh khỏi ước tính, ghi thời điểm và hỏi đơn vị đào tạo về chính sách hỗ trợ hiện hành.\n\nCùng gia đình xem các kịch bản khác nhau mà không giả định học bổng hay việc làm thêm chắc chắn sẽ có. Ghi khoản nào có thể điều chỉnh, khoản nào cần kế hoạch dự phòng và câu hỏi cần được trường giải đáp. Ngân sách là công cụ trao đổi và cân nhắc khả năng, không phải phép đo giá trị của một ngành hay sự bảo đảm rằng lựa chọn nào cũng khả thi.",
    section: "major", audience: "Học sinh THPT và gia đình", readingMinutes: 4, tags: ["ngân sách", "chi phí học tập", "ra quyết định"], sourceUrl: "",
  },
  {
    id: "roadmap-goals",
    slug: "bien-muc-tieu-dai-han-thanh-buoc-nho",
    title: "Biến mục tiêu dài hạn thành bước nhỏ",
    summary: "Lập lộ trình linh hoạt với hành động gần nhất, mốc xem lại và phương án điều chỉnh.",
    body: "Một mục tiêu như tìm hiểu lĩnh vực thiết kế còn quá rộng để bắt đầu. Hãy chia thành bước trong tuần này, bước trong tháng này và một mốc xem lại sau đó. Mỗi bước nên mô tả hành động bạn kiểm soát được, ví dụ hoàn thành một bài tập hoặc hỏi một người về công việc của họ.\n\nGhi điều kiện cần thiết như thời gian, thiết bị và người hỗ trợ. Nếu bước đầu quá khó, hãy thu nhỏ; nếu không còn phù hợp, hãy cập nhật kế hoạch. Lộ trình tốt không phải lời cam kết không đổi mà là công cụ giúp bạn học từ hành động và chọn bước kế tiếp.",
    section: "roadmap", audience: "Học sinh THPT", readingMinutes: 4, tags: ["lập kế hoạch", "mục tiêu", "bước nhỏ"], sourceUrl: "",
  },
  {
    id: "roadmap-skill",
    slug: "lap-ke-hoach-ren-mot-ky-nang",
    title: "Lập kế hoạch rèn một kỹ năng",
    summary: "Chọn một kỹ năng, nhiệm vụ thực hành, dấu hiệu tiến bộ và lịch ôn tập vừa sức.",
    body: "Đừng đặt mục tiêu chung chung như “giỏi giao tiếp hơn”. Hãy chọn hành vi cụ thể: trình bày ý chính trong ba phút, hỏi rõ yêu cầu của nhóm hoặc viết email có cấu trúc. Tìm một nhiệm vụ phù hợp để luyện tập và xác định ai có thể cho phản hồi.\n\nChia thời gian luyện thành các lần ngắn, có khoảng nghỉ và ngày xem lại. Lưu sản phẩm đầu tiên để so sánh với sản phẩm sau, nhưng chú ý tiến bộ trong cách làm chứ không chỉ điểm số. Nếu kế hoạch không vừa lịch học, điều chỉnh khối lượng để có thể duy trì.",
    section: "roadmap", audience: "Học sinh THPT và sinh viên", readingMinutes: 4, tags: ["kỹ năng", "luyện tập", "kế hoạch"], sourceUrl: "",
  },
  {
    id: "roadmap-project",
    slug: "dung-du-an-ca-nhan-de-hoc-va-thu",
    title: "Dùng dự án cá nhân để học và thử",
    summary: "Tạo một sản phẩm nhỏ có mục đích, người xem và tiêu chí hoàn thành rõ ràng.",
    body: "Một dự án nhập môn có thể là bản khảo sát, trang giới thiệu, bộ ảnh, mô hình đơn giản hoặc buổi chia sẻ kiến thức. Chọn vấn đề bạn muốn khám phá, xác định người sẽ dùng hoặc xem sản phẩm, rồi đặt giới hạn thời gian và công cụ.\n\nGhi lại quyết định, điều bạn gặp khó và cách bạn tìm hỗ trợ. Sau khi hoàn thành bản đầu tiên, xin phản hồi từ người phù hợp và chọn một cải tiến. Dự án không cần hoàn hảo hay mang tính thương mại; nó giúp bạn trải nghiệm cách một công việc được bắt đầu, điều chỉnh và chia sẻ.",
    section: "roadmap", audience: "Học sinh THPT và sinh viên", readingMinutes: 4, tags: ["dự án", "portfolio", "thực hành"], sourceUrl: "",
  },
  {
    id: "roadmap-portfolio",
    slug: "luu-lai-minh-chung-qua-trinh-hoc",
    title: "Lưu lại minh chứng trong quá trình học",
    summary: "Tổ chức sản phẩm, phản hồi và ghi chú để nhìn lại quá trình trưởng thành.",
    body: "Tạo một nơi lưu sản phẩm học tập, dự án, chứng nhận phù hợp và ghi chú phản tư. Với mỗi mục, thêm ngày, bối cảnh, phần bạn đóng góp và điều đã học. Xin phép trước khi đưa thông tin hoặc hình ảnh của người khác vào hồ sơ.\n\nMỗi vài tháng, chọn một số sản phẩm tiêu biểu và viết ngắn về sự thay đổi giữa bản đầu với bản sau. Hồ sơ không cần phô trương; nó giúp bạn nhận diện năng lực đang phát triển và kể câu chuyện học tập bằng ví dụ cụ thể. Không đưa dữ liệu cá nhân nhạy cảm lên nơi công khai.",
    section: "roadmap", audience: "Học sinh THPT và sinh viên", readingMinutes: 4, tags: ["hồ sơ học tập", "minh chứng", "phản tư"], sourceUrl: "",
  },
  {
    id: "roadmap-change",
    slug: "dieu-chinh-lo-trinh-khi-ke-hoach-thay-doi",
    title: "Điều chỉnh lộ trình khi kế hoạch thay đổi",
    summary: "Xem lại mục tiêu theo dữ kiện mới mà không coi việc đổi kế hoạch là thất bại.",
    body: "Khi một lựa chọn không còn phù hợp, tách điều đã biết khỏi điều đang lo lắng. Bạn có thể đã có thêm trải nghiệm, điều kiện gia đình thay đổi hoặc nhận ra một yêu cầu học tập cần chuẩn bị thêm. Ghi rõ yếu tố nào khiến bạn muốn xem lại kế hoạch.\n\nXác định phần có thể giữ lại, phần cần thay và thông tin còn thiếu. Nói chuyện với người tin cậy, rồi chọn một thử nghiệm nhỏ trước khi thay đổi lớn nếu thời gian cho phép. Một kế hoạch có điểm xem lại sẽ linh hoạt hơn lời hứa phải đi theo một con đường duy nhất.",
    section: "roadmap", audience: "Học sinh THPT và gia đình", readingMinutes: 4, tags: ["điều chỉnh", "kế hoạch", "kiên trì"], sourceUrl: "",
  },
  {
    id: "roadmap-cv",
    slug: "viet-cv-trung-thuc-cho-nguoi-moi",
    title: "Viết CV trung thực khi kinh nghiệm còn ít",
    summary: "Chuyển dự án, học tập và hoạt động thành bằng chứng phù hợp mà không thêm thắt.",
    body: "CV cho người mới có thể trình bày dự án học tập, hoạt động cộng đồng, công việc gia đình hoặc sản phẩm cá nhân nếu liên quan đến vị trí. Với mỗi mục, nêu bối cảnh, phần việc bạn trực tiếp đảm nhiệm, hành động cụ thể và kết quả có thể kiểm tra. Không biến việc tham dự thành kinh nghiệm chuyên môn, nhận công việc nhóm là thành tích cá nhân hay tự nhận kỹ năng chưa có bằng chứng.\n\nĐọc tin tuyển dụng, chọn các yêu cầu bạn thật sự đáp ứng và điều chỉnh thứ tự nội dung theo chúng. Kiểm tra lỗi, ngày tháng, quyền chia sẻ của tài liệu nhóm và thông tin cá nhân quá nhạy cảm. Nhờ người tin cậy đọc thử xem họ có hiểu vai trò của bạn không. CV tốt không đảm bảo được mời phỏng vấn; nó giúp trình bày sự thật một cách rõ ràng.",
    section: "roadmap", audience: "Học sinh THPT và sinh viên", readingMinutes: 4, tags: ["CV", "hồ sơ", "trung thực"], sourceUrl: "",
  },
  {
    id: "opportunity-volunteer",
    slug: "chon-hoat-dong-tinh-nguyen-phu-hop",
    title: "Chọn hoạt động tình nguyện phù hợp",
    summary: "Tìm hiểu mục tiêu, thời gian và trách nhiệm của hoạt động trước khi đăng ký.",
    body: "Một hoạt động tình nguyện có thể giúp bạn đóng góp và học cách phối hợp, nhưng cần phù hợp với lịch học và điều kiện cá nhân. Trước khi đăng ký, tìm hiểu tổ chức phụ trách, nhiệm vụ cụ thể, thời lượng, chi phí nếu có và cách bảo đảm an toàn cho người tham gia.\n\nChọn vai trò bạn có thể thực hiện có trách nhiệm thay vì đăng ký thật nhiều. Sau hoạt động, ghi lại điều bạn đã làm, điều học được và phản hồi từ nhóm. Tôn trọng người nhận hỗ trợ; không tự ý chụp hoặc chia sẻ thông tin, hình ảnh riêng tư.",
    section: "opportunity", audience: "Học sinh THPT", readingMinutes: 4, tags: ["tình nguyện", "trải nghiệm", "trách nhiệm"], sourceUrl: "",
  },
  {
    id: "opportunity-club",
    slug: "hoc-ky-nang-tu-cau-lac-bo-va-nhom",
    title: "Học kỹ năng từ câu lạc bộ và nhóm",
    summary: "Tìm vai trò vừa sức trong cộng đồng học tập để luyện phối hợp và chủ động.",
    body: "Khi tham gia câu lạc bộ, hãy hỏi nhóm đang cần hỗ trợ công việc nào, thời gian cam kết ra sao và ai sẽ hướng dẫn thành viên mới. Một vai trò nhỏ như ghi biên bản, chuẩn bị tài liệu hoặc điều phối một phần hoạt động cũng có thể tạo cơ hội học thật.\n\nĐặt mục tiêu học tập bên cạnh mục tiêu thành tích: bạn muốn luyện giao tiếp, tổ chức hay sáng tạo? Sau mỗi hoạt động, tự đánh giá điều hiệu quả và điều cần trao đổi với nhóm. Đừng nhận quá nhiều trách nhiệm nếu ảnh hưởng sức khỏe hoặc việc học.",
    section: "opportunity", audience: "Học sinh THPT và sinh viên", readingMinutes: 4, tags: ["câu lạc bộ", "làm việc nhóm", "kỹ năng"], sourceUrl: "",
  },
  {
    id: "opportunity-job-shadow",
    slug: "chuan-bi-cho-buoi-quan-sat-nghe",
    title: "Chuẩn bị cho buổi quan sát nghề",
    summary: "Đặt câu hỏi, thống nhất ranh giới quan sát và ghi chú điều học được.",
    body: "Trước buổi quan sát, xác nhận thời gian, địa điểm, người liên hệ, quy định an toàn và những khu vực không được ghi hình. Chuẩn bị một vài câu hỏi về nhiệm vụ, kỹ năng và cách phối hợp; để ý quy định bảo mật tại nơi làm việc.\n\nTrong buổi trải nghiệm, ưu tiên quan sát và làm theo hướng dẫn thay vì cản trở công việc. Sau đó gửi lời cảm ơn và ghi lại điều làm bạn ngạc nhiên, điều muốn tìm hiểu thêm. Một buổi quan sát chỉ phản ánh một người và một bối cảnh, nên hãy dùng nó như manh mối chứ không phải kết luận cuối cùng.",
    section: "opportunity", audience: "Học sinh THPT", readingMinutes: 4, tags: ["quan sát nghề", "trải nghiệm", "đặt câu hỏi"], sourceUrl: "",
  },
  {
    id: "opportunity-internship",
    slug: "tim-hieu-thuc-tap-va-co-hoi-cho-nguoi-moi",
    title: "Tìm hiểu thực tập và cơ hội cho người mới",
    summary: "Đọc kỹ yêu cầu, người hướng dẫn và nội dung học được trước khi ứng tuyển.",
    body: "Cơ hội dành cho người mới có thể khác nhau về thời gian, nhiệm vụ, hỗ trợ và điều kiện tham gia. Hãy xem tổ chức có nêu rõ người hướng dẫn, mục tiêu học tập, lịch làm và cách liên hệ hay không. Cảnh giác với yêu cầu đóng phí hoặc cung cấp dữ liệu nhạy cảm không cần thiết.\n\nNếu cơ hội chưa phù hợp độ tuổi hoặc điều kiện của bạn, có thể tìm dự án trường học, khóa học hoặc hoạt động cộng đồng an toàn hơn. Hỏi người lớn đáng tin cậy trước khi chia sẻ giấy tờ hay ký cam kết. Hướng tới việc học hỏi có trách nhiệm, không chỉ thêm một dòng vào hồ sơ.",
    section: "opportunity", audience: "Học sinh THPT lớn tuổi và sinh viên", readingMinutes: 4, tags: ["thực tập", "cơ hội", "an toàn"], sourceUrl: "",
  },
  {
    id: "opportunity-interview",
    slug: "chuan-bi-phong-van-bang-vi-du-cu-the",
    title: "Chuẩn bị phỏng vấn bằng ví dụ cụ thể",
    summary: "Luyện kể trải nghiệm có cấu trúc và đặt câu hỏi để hiểu rõ nhiệm vụ trước khi nhận lời.",
    body: "Hãy chuẩn bị vài câu chuyện từ học tập, dự án hoặc hoạt động nhóm: tình huống là gì, bạn chịu trách nhiệm phần nào, đã làm gì và rút ra điều gì. Nêu rõ đóng góp của người khác, không phóng đại kết quả; nếu chưa từng làm nhiệm vụ được hỏi, thành thật về giới hạn và nói cách bạn sẽ học.\n\nTập trả lời ngắn gọn rồi chuẩn bị câu hỏi về nhiệm vụ hằng ngày, người hướng dẫn, cách nhận phản hồi, thời gian và điều kiện. Xác minh ai sẽ tham gia buổi trao đổi và kênh liên hệ. Phỏng vấn là cuộc trao đổi hai chiều, không cần chia sẻ mật khẩu, mã xác thực hay dữ liệu cá nhân không liên quan; bạn có thể xin thời gian suy nghĩ trước khi cam kết.",
    section: "opportunity", audience: "Học sinh THPT lớn tuổi và sinh viên", readingMinutes: 4, tags: ["phỏng vấn", "chuẩn bị", "giao tiếp"], sourceUrl: "",
  },
  {
    id: "opportunity-safe-jobs",
    slug: "kiem-tra-tin-tuyen-dung-an-toan",
    title: "Kiểm tra tin tuyển dụng an toàn",
    summary: "Xác minh đơn vị, nhiệm vụ và yêu cầu dữ liệu trước khi ứng tuyển hoặc nhận việc.",
    body: "Trước khi phản hồi một tin tuyển dụng, tìm tên đơn vị qua kênh chính thức mà bạn tự truy cập, đối chiếu địa chỉ liên hệ, nhiệm vụ và điều kiện với các thông tin công khai khác. Hỏi rõ người phụ trách, nơi làm, lịch, cách hướng dẫn và mọi khoản phí. Tin nhắn thúc ép quyết định ngay, lời hứa chắc chắn hoặc mô tả mơ hồ là lý do cần tạm dừng để kiểm tra, không phải bằng chứng duy nhất để kết luận gian lận.\n\nKhông chuyển tiền để được nhận việc, không cung cấp mật khẩu hoặc mã xác thực, và không gửi giấy tờ nhạy cảm qua liên kết chưa xác minh. Nhờ người lớn hoặc cố vấn tin cậy xem lại, nhất là khi bạn còn nhỏ tuổi. Nếu thông tin vẫn không nhất quán, không tiếp tục gửi dữ liệu và báo cho người hỗ trợ phù hợp.",
    section: "opportunity", audience: "Học sinh THPT và sinh viên", readingMinutes: 4, tags: ["việc làm an toàn", "tuyển dụng", "quyền riêng tư"], sourceUrl: "",
  },
];

const sectionGuidance: Readonly<Record<CareerSection, {
  readonly lens: string;
  readonly process: string;
  readonly checklist: string;
  readonly limits: string;
}>> = {
  self: {
    lens: "Xem nhận xét về bản thân như giả thuyết cần đối chiếu với hành vi ở nhiều thời điểm. Giá trị, sở thích và năng lực có thể đổi thứ tự theo hoàn cảnh; không câu trả lời riêng lẻ nào định nghĩa toàn bộ con người hoặc quyết định nghề phù hợp.",
    process: "Mô tả một trải nghiệm bằng sự kiện cụ thể; phân biệt điều bạn trực tiếp làm với đánh giá của người khác; ghi yếu tố môi trường và hỗ trợ; sau đó chọn một thử nghiệm nhỏ để kiểm tra điều còn phân vân. Hãy lưu cả điều chưa hiệu quả để hiểu bối cảnh.",
    checklist: "Trước khi kết luận, hỏi: bằng chứng nào là của mình; mình đã quan sát hơn một bối cảnh chưa; điều gì có thể thay đổi; bước thử có đủ nhỏ, an toàn và phù hợp nguồn lực không? Nếu ghi nhận góp ý, giữ lại hành vi cụ thể thay vì nhận một nhãn tính cách.",
    limits: "Đây là nội dung giáo dục để tự phản tư, không phải công cụ đánh giá đã được kiểm định, chẩn đoán tâm lý hay lời hứa dự đoán nghề nghiệp. Các khung sở thích như RIASEC chỉ gợi ý câu hỏi, không xác nhận một nghề dành riêng cho bạn.",
  },
  industry: {
    lens: "Nghiên cứu công việc như chuỗi nhiệm vụ, quyết định, công cụ và quan hệ phối hợp, không chỉ như tên ngành. Mô tả từ một nơi có thể không đại diện cho toàn lĩnh vực; bối cảnh, tổ chức và vai trò làm thay đổi trải nghiệm hằng ngày.",
    process: "Chọn một vai trò cụ thể; đọc mô tả từ nguồn đáng tin; đánh dấu động từ nhiệm vụ và kỹ năng; hỏi người trong lĩnh vực về một ngày làm việc thực tế; cuối cùng đối chiếu với yêu cầu đào tạo hoặc quy định chính thức liên quan. Lưu riêng những điều chưa xác minh.",
    checklist: "Ghi nguồn và thời điểm xem; phân biệt nhiệm vụ với tiêu chí tuyển; tìm hiểu đào tạo, giám sát, môi trường và giới hạn trách nhiệm; không xin hoặc chia sẻ dữ liệu riêng tư khi trò chuyện tìm hiểu. So sánh nhiều góc nhìn trước khi tổng quát.",
    limits: "Bài viết không khẳng định mức lương, nhu cầu tuyển dụng, điều kiện hành nghề hoặc kết quả nghề nghiệp. Thông tin đó thay đổi theo vai trò, địa phương và thời điểm; hãy kiểm tra nguồn có thẩm quyền hiện hành.",
  },
  major: {
    lens: "Ngành học là trải nghiệm đào tạo, không phải lời đảm bảo cho một chức danh. Hãy xem kiến thức, phương pháp học, thực hành, hỗ trợ và điều kiện đầu vào của chương trình cụ thể. Cùng tên ngành không có nghĩa mọi chương trình có cấu trúc giống nhau.",
    process: "Chọn một vài chương trình để đối chiếu; đọc tài liệu đào tạo chính thức; nối học phần với năng lực và dạng bài tập; hỏi đơn vị hoặc người học về điểm chưa rõ; sau đó thử một hoạt động nhập môn liên quan để kiểm tra cảm nhận của mình về quá trình học.",
    checklist: "Kiểm tra đúng tên chương trình, học phần, điều kiện tiên quyết, cách đánh giá, cơ hội thực hành, hỗ trợ người học và nguồn tài chính. Ghi ngày cùng nguồn cho thông tin có thể thay đổi, và tách dữ kiện chính thức khỏi trải nghiệm cá nhân.",
    limits: "Nội dung không xếp hạng trường, xác nhận quyền hành nghề hay hứa hẹn đầu ra. Chương trình và quy định có thể thay đổi; quyết định cần dựa trên tài liệu chính thức hiện hành và hoàn cảnh riêng của người học.",
  },
  roadmap: {
    lens: "Lộ trình hữu ích biến ý định thành hành động quan sát được nhưng vẫn có chỗ điều chỉnh khi hoàn cảnh thay đổi. Ưu tiên bằng chứng học được, phản hồi và sức khỏe thay vì chạy theo danh sách chứng chỉ hoặc lịch trình quá tải.",
    process: "Xác định mục tiêu gần; chọn một kỹ năng hoặc nhiệm vụ liên quan; chia thành bước nhỏ; tạo sản phẩm hay ghi chép chứng minh; xin phản hồi; rồi xem lại ở mốc đã định. Nếu gặp trở ngại, giảm phạm vi hoặc đổi cách học thay vì kết luận mình không phù hợp.",
    checklist: "Mỗi bước cần thời lượng thực tế, tài nguyên hợp pháp, tiêu chí hoàn thành, người hỗ trợ nếu cần và phương án dự phòng. CV, portfolio hay câu trả lời phỏng vấn phải trung thực, bảo vệ dữ liệu cá nhân và tôn trọng đóng góp của người khác.",
    limits: "Đây là gợi ý tự tổ chức học tập, không bảo đảm được nhận thực tập hoặc việc làm. Quy trình và tiêu chí của mỗi nơi khác nhau; cần xác minh điều kiện, quyền lợi và chủ động dừng nếu cơ hội không an toàn.",
  },
  opportunity: {
    lens: "Cơ hội chỉ hữu ích khi nhiệm vụ, điều kiện, hỗ trợ và ranh giới phù hợp với người tham gia. Đừng chỉ nhìn lời quảng bá hay danh tiếng; xác minh độc lập ai chịu trách nhiệm, bạn được yêu cầu làm gì và dữ liệu nào cần cung cấp.",
    process: "Tìm cơ hội qua kênh đáng tin; kiểm tra đơn vị qua nguồn chính thức; đọc kỹ nhiệm vụ và điều kiện; hỏi về người hướng dẫn, thời gian, chi phí, bảo mật và quyền rút lui; xin người đáng tin xem lại nếu còn nghi ngờ. Giữ trao đổi quan trọng bằng văn bản.",
    checklist: "Không chuyển tiền để được nhận việc, không chia sẻ mật khẩu hay mã xác thực, không gửi giấy tờ nhạy cảm khi chưa rõ lý do và kênh. Cần hỏi rõ nơi làm, người liên hệ, nhiệm vụ, giờ giấc, hỗ trợ và cách báo cáo vấn đề.",
    limits: "Checklist không thể loại bỏ toàn bộ rủi ro và một dấu hiệu riêng lẻ không tự kết luận cơ hội là gian lận. Khi bị thúc ép hoặc không xác minh được, hãy tạm dừng, tìm kênh liên hệ độc lập và nhờ người lớn đáng tin hỗ trợ.",
  },
};

const kindBySection: Readonly<Record<CareerSection, CareerArticleKind>> = {
  self: "self-discovery",
  industry: "industry-guide",
  major: "major-guide",
  roadmap: "career-path",
  opportunity: "career-path",
};

function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === "object" && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const child of Object.values(value as Record<string, unknown>)) deepFreeze(child);
  }
  return value;
}

const sectionCounters: Record<CareerSection, number> = {
  self: 0, industry: 0, major: 0, roadmap: 0, opportunity: 0,
};

export const careerLibraryArticles: readonly CareerLibraryArticle[] = deepFreeze(
  curatedReferences.map((seed) => {
    const ordinal = ++sectionCounters[seed.section];
    const id = `career-${seed.section}-${String(ordinal).padStart(2, "0")}`;
    const kind = kindBySection[seed.section];
    const audience = seed.audience;
    const guidance = sectionGuidance[seed.section];
    const practice = seed.section === "self"
      ? `Bài tập: Với chủ đề “${seed.title}”, hãy ghi một ví dụ từ trải nghiệm thật, điều bạn đã làm và điều kiện giúp bạn. Tách cảm nhận khỏi dữ kiện, rồi hỏi người từng quan sát bạn xem họ nhận ra hành vi nào. Chọn một thử nghiệm nhỏ để kiểm tra giả thuyết trong tuần tới.`
      : seed.section === "industry"
        ? `Bài tập: Với chủ đề “${seed.title}”, tìm một mô tả vai trò từ nguồn đáng tin và đánh dấu nhiệm vụ, người phối hợp, kỹ năng cùng yêu cầu đào tạo. Ghi nguồn và điểm chưa rõ; nếu trò chuyện với người trong nghề, hỏi về công việc thường ngày chứ không xin thông tin riêng tư.`
        : seed.section === "major"
          ? `Bài tập: Với chủ đề “${seed.title}”, chọn một chương trình cụ thể và đọc mục tiêu, học phần cùng cách đánh giá. Ghi điều đã xác minh, điều cần hỏi và một hoạt động nhập môn bạn có thể thử. Nếu so sánh nhiều nơi, dùng cùng tiêu chí và nguồn chính thức.`
          : seed.section === "roadmap"
            ? `Bài tập: Với chủ đề “${seed.title}”, đặt một mục tiêu gần, chia thành ba bước nhỏ và xác định sản phẩm hoặc ghi chép chứng minh mỗi bước. Chọn tài nguyên hợp pháp, thời lượng thực tế, người có thể phản hồi và một phương án thay thế nếu lịch thay đổi.`
            : `Bài tập: Với chủ đề “${seed.title}”, ghi rõ nhiệm vụ bạn quan tâm và ba câu hỏi về người phụ trách, điều kiện, thời gian cùng dữ liệu được yêu cầu. Xác minh tổ chức qua kênh độc lập; nhờ người đáng tin xem lại trước khi gửi hồ sơ hoặc cam kết.`;
    const body = [
      seed.body,
      `NGUYÊN TẮC\n${guidance.lens}`,
      `CÁCH TIẾN HÀNH\n${guidance.process}`,
      `THỰC HÀNH VÀ CHECKLIST\n${practice}\n${guidance.checklist}`,
      `GIỚI HẠN\n${guidance.limits}`,
      `BƯỚC TIẾP THEO\nSau khi đọc phần “${seed.title}”, ghi một câu hỏi còn bỏ ngỏ, một việc bạn có thể làm trong thời gian tới và cách xem liệu việc đó có hữu ích hay không. ${seed.summary} Không cần đưa ra quyết định cuối cùng ngay; cập nhật suy nghĩ khi có bằng chứng mới.`,
    ].join("\n\n");
    const metadata: Record<string, string> = {
      libraryId: id,
      careerSection: seed.section,
      audience,
      readingMinutes: String(Math.max(seed.readingMinutes, Math.ceil(body.length / 850))),
      contentType: "article",
    };
    if (kind === "self-discovery") metadata.category = ["R", "I", "A", "S", "E", "C"][ordinal - 1];
    if (kind === "industry-guide" || kind === "career-path") metadata.industrySlug = "general";
    if (kind === "major-guide") metadata.programCode = `general-${seed.slug}`;
    if (kind === "career-path") {
      metadata.steps = JSON.stringify([
        "Tìm hiểu thông tin và xác minh điều kiện phù hợp với hoàn cảnh.",
        "Thử một bước nhỏ, lưu bằng chứng học tập và xin phản hồi.",
        "Rà soát giới hạn, cập nhật kế hoạch và chọn hành động tiếp theo.",
      ]);
    }
    return {
      ...seed,
      id,
      body,
      audience,
      readingMinutes: Number(metadata.readingMinutes),
      kind,
      metadata,
      sourceUrl: "",
    };
  }),
);

export function getCareerLibraryArticle(slug: string): CareerLibraryArticle | undefined {
  return careerLibraryArticles.find((article) => article.slug === slug);
}
