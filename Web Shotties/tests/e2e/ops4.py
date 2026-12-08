"""E2E đợt 1: nháp, sửa, nội dung, giờ mở bán, hàng chờ, khóa cấu trúc, ẩn, hủy sự kiện, Admin tạo sự kiện. Chạy sau smoke.py trên cùng server/database."""
import os, copy
from playwright.sync_api import sync_playwright
B="http://localhost:3100"; res=[]
def ck(n,o,i=""): res.append((n,o)); print(("PASS " if o else "FAIL ")+n+(" | "+str(i)[:150] if i else ""))
with sync_playwright() as p:
    br=p.chromium.launch()
    def ctx(t,w=1440): c=br.new_context(viewport={"width":w,"height":900}); c.add_cookies([{"name":"shotties_session","value":t,"url":B}]); return c
    cs={k:ctx(os.environ["TOK_"+k]) for k in ("ADMIN","ORG","ORG2","CUST")}; A,O,O2,C=[cs[k].request for k in ("ADMIN","ORG","ORG2","CUST")]; anon=br.new_context().request
    base={"title":"Đêm Nhạc Sửa Được","city":"Hải Phòng","startsAt":"2027-07-01T12:00:00+07:00","description":"Một đêm nhạc đáng nhớ.","schedule":"18:00 Mở cổng\n19:30 Biểu diễn chính","rules":"Không mang chai thủy tinh.","refundPolicy":"Hoàn vé nếu sự kiện bị hủy.",
          "zones":[{"name":"GA","color":"#8B3DFF","capacity":100}],"ticketTypes":[{"name":"GA","priceVnd":200000,"total":50,"zone":"GA"}]}
    d=O.post(B+"/api/organizer/events",data={**base,"submit":False}); ck("lưu nháp",d.status==200 and d.json()["status"]=="DRAFT",d.text()[:80]); eid=d.json()["id"]
    ev=lambda: [e for e in O.get(B+"/api/organizer/events").json() if e["id"]==eid][0]
    slug=ev()["slug"]; NF="Không tìm thấy trang"
    def gone(path): x=cs["CUST"].new_page(); x.goto(B+path,wait_until="load"); x.wait_for_timeout(1500); t=x.inner_text("body"); x.close(); return NF in t
    ck("nháp không hiện ở trang công khai (trang không tìm thấy)",gone("/events/"+slug))
    ck("Organizer khác không xem được bản nháp (404)",O2.get(B+f"/api/organizer/events/{eid}").status==404)
    ck("sửa nội dung bản nháp",O.put(B+f"/api/organizer/events/{eid}",data={**base,"submit":False,"description":"Mô tả mới"}).status==200 and O.get(B+f"/api/organizer/events/{eid}").json()["description"]=="Mô tả mới")
    s=O.put(B+f"/api/organizer/events/{eid}",data={**base,"submit":True}); ck("gửi duyệt từ bản nháp",s.status==200 and s.json()["status"]=="PENDING_APPROVAL",s.text()[:80])
    ck("đang chờ duyệt: Organizer không sửa được (409)",O.put(B+f"/api/organizer/events/{eid}",data={**base,"submit":False}).status==409)
    ck("Admin từ chối không lý do bị chặn (400)",A.post(B+f"/api/admin/events/{eid}",data={"action":"reject"}).status==400)
    ck("Admin từ chối có lý do",A.post(B+f"/api/admin/events/{eid}",data={"action":"reject","reason":"Thiếu quy định an ninh"}).status==200 and ev()["rejectReason"]=="Thiếu quy định an ninh")
    r2=O.put(B+f"/api/organizer/events/{eid}",data={**base,"rules":"Không mang chai thủy tinh. Kiểm tra an ninh tại cổng.","submit":True}); ck("sửa và gửi duyệt lại sau khi bị từ chối",r2.status==200 and r2.json()["status"]=="PENDING_APPROVAL" and ev()["rejectReason"] is None)
    ck("Admin duyệt và publish",A.post(B+f"/api/admin/events/{eid}",data={"action":"approve"}).status==200 and A.post(B+f"/api/admin/events/{eid}",data={"action":"publish"}).status==200)
    tt=ev()["ticketTypes"][0]["id"]
    def page(path="/events/"+slug):
        x=cs["CUST"].new_page(); st=x.goto(B+path,wait_until="load").status; x.wait_for_timeout(1500); t=x.inner_text("body"); x.close(); return st,t
    st,t=page(); ck("trang sự kiện hiện giới thiệu, lịch trình, quy định, chính sách",st==200 and "Một đêm nhạc đáng nhớ." in t and "19:30 Biểu diễn chính" in t and "Kiểm tra an ninh tại cổng" in t and "Hoàn vé nếu sự kiện bị hủy" in t)
    # giờ mở bán
    fut="2027-06-20T12:00:00+07:00"; ck("đặt giờ mở bán trong tương lai (sự kiện đang bán, chưa có đơn)",O.put(B+f"/api/organizer/events/{eid}",data={**base,"submit":False,"saleStartsAt":fut}).status==200)
    st,t=page(); ck("trang sự kiện báo giờ mở bán",("Mở bán lúc" in t))
    bk=C.post(B+"/api/bookings",data={"acceptTerms":True,"ticketTypeId":tt,"quantity":1}); ck("chưa đến giờ mở bán: đặt vé bị từ chối",bk.status==400 and "giờ mở bán" in bk.text(),bk.text()[:80])
    ck("đặt giờ mở bán trước giờ hiện tại (xóa)",O.put(B+f"/api/organizer/events/{eid}",data={**base,"submit":False,"saleStartsAt":None}).status==200)
    ck("lưu lại cùng cấu trúc: mã loại vé không đổi",ev()["ticketTypes"][0]["id"]==tt)
    ck("giờ mở bán sau giờ diễn ra bị từ chối (400)",O.put(B+f"/api/organizer/events/{eid}",data={**base,"submit":False,"saleStartsAt":"2027-08-01T12:00:00+07:00"}).status==400)
    code=C.post(B+"/api/bookings",data={"acceptTerms":True,"ticketTypeId":tt,"quantity":1}).json()["code"]; ck("khách đặt và thanh toán vé",C.post(B+"/api/payments/demo",data={"code":code,"outcome":"success"}).json().get("result")=="confirmed")
    # khóa cấu trúc
    g=O.get(B+f"/api/organizer/events/{eid}").json(); ck("đã có đơn: cấu trúc bị khóa",g["structureLocked"] is True)
    pr=O.put(B+f"/api/organizer/events/{eid}",data={**base,"submit":False,"description":"Mô tả sau khi bán","ticketTypes":[{"name":"GA","priceVnd":999000,"total":50,"zone":"GA"}]}).json()
    g2=O.get(B+f"/api/organizer/events/{eid}").json(); ck("đổi giá bị bỏ qua, nội dung vẫn được sửa",pr["structureLocked"] is True and g2["ticketTypes"][0]["priceVnd"]==200000 and g2["description"]=="Mô tả sau khi bán",g2["ticketTypes"][0]["priceVnd"])
    # hàng chờ
    O.put(B+f"/api/organizer/events/{eid}",data={**base,"submit":False,"queueEnabled":True}); st,t=page(); ck("bật hàng chờ: trang sự kiện hiện Hàng chờ ảo","Hàng chờ ảo" in t)
    O.put(B+f"/api/organizer/events/{eid}",data={**base,"submit":False,"queueEnabled":False}); st,t=page(); ck("tắt hàng chờ: không còn Hàng chờ ảo","Hàng chờ ảo" not in t)
    # ẩn và hiện lại
    ck("Admin ẩn sự kiện",A.post(B+f"/api/admin/events/{eid}",data={"action":"unpublish"}).status==200 and gone("/events/"+slug))
    ck("Admin publish lại",A.post(B+f"/api/admin/events/{eid}",data={"action":"publish"}).status==200 and not gone("/events/"+slug))
    # hủy
    ck("hủy không lý do bị chặn (400)",A.post(B+f"/api/admin/events/{eid}",data={"action":"cancel"}).status==400)
    ck("Admin hủy sự kiện có lý do",A.post(B+f"/api/admin/events/{eid}",data={"action":"cancel","reason":"Nghệ sĩ không thể biểu diễn"}).status==200)
    ck("sự kiện hủy: trang công khai không còn, không đặt được vé",gone("/events/"+slug) and C.post(B+"/api/bookings",data={"acceptTerms":True,"ticketTypeId":tt,"quantity":1}).status==400)
    tk=[t for t in C.get(B+"/api/tickets").json() if t["event"]=="Đêm Nhạc Sửa Được"]; ck("vé của khách chuyển CANCELLED",len(tk)==1 and tk[0]["status"]=="CANCELLED",tk[:1] and tk[0]["status"])
    ck("khách nhận thông báo sự kiện bị hủy",any("Sự kiện bị hủy"==n["title"] for n in C.get(B+"/api/notifications").json()["items"]))
    ck("Organizer nhận thông báo và không sửa được sự kiện đã hủy (409)",O.put(B+f"/api/organizer/events/{eid}",data={**base,"submit":False}).status==409 and any("đã bị hủy" in n["body"] for n in O.get(B+"/api/notifications").json()["items"]))
    ck("hủy lần hai bị từ chối (409)",A.post(B+f"/api/admin/events/{eid}",data={"action":"cancel","reason":"lần hai"}).status==409)
    pid=[x for x in A.get(B+"/api/admin/payments?q="+code).json()["items"]][0]["id"]
    ck("hoàn tiền đơn của sự kiện đã hủy",A.post(B+"/api/admin/payments/"+pid,data={"action":"refund","reason":"sự kiện bị hủy"}).status==200 and [t for t in C.get(B+"/api/tickets").json() if t["event"]=="Đêm Nhạc Sửa Được"][0]["status"]=="REFUNDED")
    # Admin tạo sự kiện
    ad=A.post(B+"/api/organizer/events",data={**base,"title":"Sự Kiện Do Admin Tạo"}); ck("Admin tạo sự kiện: trạng thái APPROVED, không cần duyệt",ad.status==200 and ad.json()["status"]=="APPROVED",ad.text()[:80])
    lst=A.get(B+"/api/admin/events").json(); ck("sự kiện Admin tạo không thuộc Organizer nào",[e for e in lst if e["title"]=="Sự Kiện Do Admin Tạo"][0]["organizer"] is None)
    ck("Admin sửa sự kiện của Organizer qua cùng API",A.put(B+f"/api/organizer/events/{ad.json()['id']}",data={**base,"title":"Sự Kiện Do Admin Tạo","submit":False,"description":"Admin sửa"}).status==200)
    ck("Customer không tạo được sự kiện (403)",C.post(B+"/api/organizer/events",data=base).status==403)
    # giao diện
    d2=O.post(B+"/api/organizer/events",data={**base,"title":"Bản Nháp Để Thử Giao Diện","submit":False}).json()["id"]
    pg=cs["ORG"].new_page(); pg.goto(B+f"/organizer/events/{d2}/edit",wait_until="load"); pg.get_by_label("Tên sự kiện").wait_for(timeout=15000); ck("trang Sửa sự kiện nạp sẵn dữ liệu cũ",pg.get_by_label("Tên sự kiện").input_value()=="Bản Nháp Để Thử Giao Diện")
    pg.get_by_role("button",name="Tiếp tục").click(); pg.wait_for_timeout(400); ck("bước 2 có giờ mở bán và hàng chờ ảo","Bật hàng chờ ảo" in pg.inner_text("main")); pg.screenshot(path="/tmp/wiz_step2.png")
    m=br.new_context(viewport={"width":390,"height":844}); m.add_cookies([{"name":"shotties_session","value":os.environ["TOK_ORG"],"url":B}]); q=m.new_page(); q.goto(B+f"/organizer/events/{d2}/edit",wait_until="load"); q.get_by_label("Tên sự kiện").wait_for(timeout=15000); w=q.evaluate("document.documentElement.scrollWidth"); ck("trang Sửa sự kiện mobile 390px không tràn ngang",w<=390,w)
    pa=cs["ADMIN"].new_page(); pa.goto(B+"/admin",wait_until="load"); pa.wait_for_timeout(2000); t=pa.inner_text("main"); ck("trang Admin có nút Tạo sự kiện và Hủy sự kiện","Tạo sự kiện" in t and pa.get_by_role("button",name="Hủy sự kiện").count()>0)
    ma=br.new_context(viewport={"width":390,"height":844}); ma.add_cookies([{"name":"shotties_session","value":os.environ["TOK_ADMIN"],"url":B}]); qa=ma.new_page(); qa.goto(B+"/admin",wait_until="load"); qa.wait_for_timeout(2000); ck("trang Admin mobile 390px không tràn ngang",qa.evaluate("document.documentElement.scrollWidth")<=390)
    br.close()
print("TỔNG:",len(res),"kiểm tra,",len([1 for n,o in res if not o]),"lỗi",[n for n,o in res if not o])
