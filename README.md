# Lottery Insight · Production 5.3.11 / เว็บหลัก 5.4.12

แพตช์นี้นำโค้ดดึงข่าวที่ทดลองใน Labs มาใช้กับระบบหลัก โดยให้ Apps Script หลักดึงข่าวและบันทึกเอง ใช้เพียง SPREADSHEET_ID เดิมของเว็บหลัก ไม่มีขั้นตอนตั้ง ID ชีต Labs ไม่มีไฟล์สำหรับติดตั้งใน Labs

## ผลตรวจโค้ดเดิม

| ส่วน | สิ่งที่โค้ดทำ |
|---|---|
| หน้าเว็บหลัก 5.4.10 | script.js อ่าน APP_CONFIG.DATA_URL จาก config.js แล้วขอ dashboard จากเว็บหลัก ลิงก์ไป Labs เป็นทางเปิดหน้าเว็บ |
| Backend หลัก 5.3.9 | getSpreadsheet_ เปิด SPREADSHEET_ID ของตัวเอง ส่วน syncLotteryNewsInternal_ เรียก newsFetchVerifiedPublisherGroups_ ดึง LotteryChecks และเก็บใน NewsArticles กับ NewsSnapshots ของตัวเอง |
| Labs 0.1.6 และ NewsPicks 0.1.1 | labBook_ เปิด LAB_SHEET_ID เพื่อเก็บข้อมูลทดลอง ส่วน labHistory_ อ่าน Results จาก MAIN_RESULTS_SHEET_ID ตามการตั้งค่าเดิม หน้า news.js ของ Labs ยังอ่าน dashboard ของเว็บหลักเพื่อแสดง LotteryChecks และอ่านข่าวทดลองจาก URL ของ Labs เอง |
| 5.3.10 ที่แนบมา | เพิ่ม newsLabsRead_ ให้โปรเจกต์หลักเปิดไฟล์ Labs จึงเกิด not-configured เมื่อไม่มี NEWS_LABS_SHEET_ID |
| 5.3.11 ในชุดนี้ | ลบเส้นทางอ่านชีต Labs ใช้วันงวดจาก Results ฝั่งหลัก ดึงหัวข่าว Google News RSS และหน้าหมวด Postjung โดยตรง ตรวจบทความก่อนเก็บด้วยวิธี POSTJUNG_AUTO ใช้ LotteryChecks ต่อได้ตามเดิม |

การแยกในแพตช์นี้หมายถึง Production ไม่ต้องใช้บริการจาก Labs ส่วนที่ Labs อ่านผลหรือสถานะเดิมยังคงอยู่ตามไฟล์ที่ตรวจ ไม่ได้ตรวจการตั้งค่าจริงในบัญชี Google ของคุณ

## ขั้นตอนติดตั้งเฉพาะ Production

1. สำรองไฟล์ Apps Script หลัก ชีตหลัก และ index.html กับ script.js รุ่นที่ใช้งานจริง ตรวจว่าอยู่ในโปรเจกต์ที่ใช้ SPREADSHEET_ID หลัก มี Results, NewsArticles, NewsSnapshots และค่าเดิม NEWS_SCHEMA_VERSION = 2.4 กับ NEWS_SOURCE_SCHEMA_VERSION = 3.0 หากต่างออกไปให้ตรวจประวัติการย้ายข้อมูลก่อน ห้ามตั้งค่าสองตัวนี้เองเพื่อข้ามการตรวจ
2. เปิด Google Sheet หลัก → Extensions → Apps Script แทนเนื้อหาไฟล์ backend เดิมด้วย PRIVATE-backend/Code.gs ใน ZIP นี้แล้ว Save อย่าวางซ้ำกับไฟล์เดิม ถ้าเคยใส่ตัวทดสอบ CheckNewsLabs.gs ไว้ ให้เลิกเรียกตัวทดสอบนั้น ไม่ต้องตั้ง TEST_MAIN_ID, TEST_LABS_ID หรือ NEWS_LABS_SHEET_ID ค่าที่เคยใส่ไว้จะถูกละเว้น
3. Run **probeLotteryNewsPostjung** ใน Editor หลัก ตัวตรวจอ่านชีตหลักและเว็บต้นทาง ไม่เขียนชีต ไม่ตั้งค่า ไม่ติดตั้ง Trigger ตรวจ Execution log ว่ามี version 5.3.11, ok=true, status=ready, accepted มากกว่า 0 และวันที่ตรงกับรอบปัจจุบัน ค่า enabled=false เป็นปกติเมื่อยังไม่ได้เปิดซิงก์จริง
4. เมื่อพร้อมเปิดใช้ ให้ Run **enableLotteryNewsPostjung** ครั้งเดียว ฟังก์ชันนี้ตรวจต้นทางซ้ำก่อนตั้ง NEWS_POSTJUNG_ENABLED เป็น 1 เมื่อเห็น enabled=true ให้ Run **syncLotteryNews** เพื่อบันทึกข่าวทันที หรือรอรอบซิงก์ตามเดิม ตรวจ diagnostics.sources.Postjung.currentRows และ insertedRows ถ้าเคยบันทึกแล้ว insertedRows อาจเป็น 0 ได้
5. Run diagnoseLotteryNews เพื่อตรวจ postjungEnabled และ verifiedCurrentDrawRows จากนั้น Deploy → Manage deployments → Edit deployment เดิม → New version → Deploy คง URL เดิม ตรวจ /exec?mode=health ต้องได้ 5.3.11 และ /exec?mode=dashboard ต้องมี newsCombined.sources.Postjung กับ newsCombined.articles
6. GitHub Pages ให้อัปโหลดเพียง github-pages-update/index.html และ github-pages-update/script.js ทับสองไฟล์ชื่อเดียวกันที่รากเว็บหลัก คง config.js, style.css, prediction-review.css, assets และ labs/ เดิมทั้งหมดไว้ อย่านำไฟล์ GS หรือ tests ขึ้น GitHub สาธารณะ เปิดเว็บใหม่ด้วย Ctrl+F5 ตรวจ UI 5.4.12

**สำคัญ** เมื่อบันทึกโค้ดแล้ว Trigger เดิมอาจรันโค้ดใหม่ได้ก่อน Deploy ส่วนการดึง Postjung อัตโนมัติปิดไว้เริ่มต้นจนกว่าจะเปิดผ่านฟังก์ชันในข้อ 4 การตรวจในข้อ 3 ไม่หยุด Trigger เดิม ไม่ต้อง Run setupSystem, installAutomation หรือ installLotteryNewsBridge เพิ่ม ระยะเว้นอัตโนมัติของข่าวคือ 6 ชั่วโมง โดย syncLottery จะถึงส่วนข่าวเมื่อซิงก์ผลสำเร็จ หากมี syncLotteryNewsScheduled ที่เคยติดตั้งไว้ ฟังก์ชันนี้ยังรองรับ Trigger ดังกล่าว ไม่เพิ่ม Trigger เอง

## เมื่อผลไม่ตรง

| ผล | ตรวจต่อ |
|---|---|
| not-configured หรือ missing-test-id | ยังรันฟังก์ชันหรือใช้ไฟล์เดิม ให้ตรวจชื่อ probeLotteryNewsPostjung และ Backend 5.3.11 |
| migration-review หรือ schema-error | ตรวจค่าเดิมและหัวตาราง 15 คอลัมน์ของ NewsArticles และ NewsSnapshots ในไฟล์หลัก ห้ามล้างประวัติ |
| no-results หรือ waiting-results | ตรวจวันที่ล่าสุดใน Results ช่วงเก็บข่าวเริ่ม 15:00 น. ของวันฐานและสิ้นสุดก่อน 14:00 น. ของวันเป้าหมาย เวลาไทย |
| empty | ตรวจ discovered, articleHttpOk และ rejected บางบทความอาจไม่ระบุเลขชัดเจน |
| error หรือ draw-changed | ตรวจสิทธิ์อ่านไฟล์หลัก วันงวด และ boardStatus หาก 403, 429 หรือ 5xx ให้รอรอบถัดไป |
| googleStatus=unavailable | ถ้าหน้าหมวด Postjung ยังได้บทความที่ตรวจผ่านก็ใช้ได้ |
| LotteryChecks ขัดข้อง | ดู newsCombined.sources.Postjung และ newsCombined.status เมื่อมีข้อมูลจะยังแสดงชุดที่เก็บไว้ |
| เห็นเฉพาะ LotteryChecks | ตรวจเวอร์ชันหน้าเว็บและ newsCombined ใน dashboard ข้อมูล news.articles เดิมสงวนไว้ให้ผู้ใช้ API รุ่นเก่า |

## ย้อนกลับ

Run disableLotteryNewsPostjung เพื่อหยุดดึง Postjung ต่อไป ประวัติและข้อมูลที่เก็บไว้ยังอยู่ หากต้องย้อนทั้งชุด ให้คืนโค้ดและหน้าเว็บจากสำเนาที่สำรองไว้แล้ว Deploy เวอร์ชันใหม่ของ deployment เดิม หากย้อนเป็น 5.3.9 ให้ตรวจ Trigger syncLotteryNewsScheduled ที่มาจาก 5.3.10 เพราะ 5.3.9 ไม่มีฟังก์ชันนี้ และตรวจสำเนาประวัติก่อนรันระบบเก่าเพราะรุ่นนั้นมีการตัดแถวตามจำนวน ข้อมูล POSTJUNG_AUTO จะไม่ถูกแสดงโดยตัวอ่าน 5.3.9

อ่าน TEST-REPORT-TH.md สำหรับรายละเอียดข้อจำกัดและผลทดสอบ
