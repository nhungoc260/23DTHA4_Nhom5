"""E2E cho trang Admin, Organizer, Staff mới. Chạy SAU smoke.py (cần sự kiện 'Sự kiện thử nghiệm' của Organizer đã publish) trên cùng server/database. Cần thêm TT_HUE (id loại vé của sự kiện đó), TOK_*."""
import os
from playwright.sync_api import sync_playwright
B="http://localhost:3100"; res=[]
def ck(n,o,i=""): res.append((n,o)); print(("PASS " if o else "FAIL ")+n+(" | "+str(i)[:150] if i else ""))
with sync_playwright() as p:
    br=p.chromium.launch()
    def ctx(t=None,w=1440,h=900):
        c=br.new_context(viewport={"width":w,"height":h})
        if t: c.add_cookies([{"name":"shotties_session","value":t,"url":B}])
        return c
    adm,org,org2,stf,cu=[ctx(os.environ[k]) for k in ("TOK_ADMIN","TOK_ORG","TOK_ORG2","TOK_STAFF","TOK_CUST")]; A,O,O2,S,C=[x.request for x in (adm,org,org2,stf,cu)]; anon=br.new_context().request
    for u,who,rq in (("/api/admin/bookings","customer",C),("/api/admin/payments","customer",C),("/api/admin/settings","customer",C),("/api/admin/tickets","organizer",O),("/api/admin/checkins","staff",S),("/api/admin/staff","organizer",O),("/api/organizer/orders","customer",C),("/api/organizer/attendees","staff",S),("/api/staff/events","customer",C)):
        ck(f"{who} gọi {u} -> 403",rq.get(B+u).status==403)
    ck("chưa đăng nhập gọi /api/staff/history -> 401",anon.get(B+"/api/staff/history").status==401)
    # mua vé trên sự kiện của Organizer
    bk=C.post(B+"/api/bookings",data={"acceptTerms":True,"ticketTypeId":os.environ["TT_HUE"],"quantity":1}); ck("khách đặt vé sự kiện của Organizer",bk.status==200,bk.text()[:80]); code=bk.json()["code"]
    ck("thanh toán demo thành công",C.post(B+"/api/payments/demo",data={"code":code,"outcome":"success"}).json().get("result")=="confirmed")
    # admin
    l=A.get(B+"/api/admin/bookings?q="+code).json(); ck("admin: tìm đơn theo mã",len(l["items"])==1 and l["items"][0]["status"]=="CONFIRMED",l["items"][:1])
    ck("admin: tìm không khớp -> rỗng",A.get(B+"/api/admin/bookings?q=KHONGCO999").json()["items"]==[])
    pl=A.get(B+"/api/admin/payments?status=SUCCESS&q="+code).json(); ck("admin: lọc thanh toán SUCCESS",len(pl["items"])==1,pl["items"][:1]); pid=pl["items"][0]["id"]
    ck("xác nhận thủ công giao dịch SUCCESS bị từ chối (409)",A.post(B+"/api/admin/payments/"+pid,data={"action":"confirm","reason":"thử nghiệm"}).status==409)
    # organizer tenant
    oo=O.get(B+"/api/organizer/orders").json(); ck("organizer thấy đơn của sự kiện mình",any(x["code"]==code for x in oo["items"]),oo["items"][:1])
    ck("organizer khác không thấy đơn đó",O2.get(B+"/api/organizer/orders").json()["items"]==[])
    at=O.get(B+"/api/organizer/attendees").json(); ck("organizer thấy người tham dự",len(at["items"])==1 and at["items"][0]["status"]=="VALID",at["items"][:1])
    ck("organizer khác không thấy người tham dự",O2.get(B+"/api/organizer/attendees").json()["items"]==[])
    ev=O.get(B+"/api/organizer/events").json()[0]["id"]; ck("organizer khác không xuất CSV được (404)",O2.get(B+f"/api/organizer/events/{ev}/attendees").status==404); ck("organizer xuất CSV được",O.get(B+f"/api/organizer/events/{ev}/attendees").status==200)
    # hoàn tiền
    ck("hoàn tiền thiếu lý do bị từ chối (400)",A.post(B+"/api/admin/payments/"+pid,data={"action":"refund","reason":""}).status==400)
    ck("hoàn tiền thành công",A.post(B+"/api/admin/payments/"+pid,data={"action":"refund","reason":"khách yêu cầu hủy"}).status==200)
    ck("hoàn tiền lần hai bị từ chối (409)",A.post(B+"/api/admin/payments/"+pid,data={"action":"refund","reason":"lần hai"}).status==409)
    tk=[t for t in C.get(B+"/api/tickets").json() if t["event"]=="Sự kiện thử nghiệm"]; ck("vé của khách chuyển REFUNDED",len(tk)==1 and tk[0]["status"]=="REFUNDED",tk[:1] and tk[0]["status"])
    ck("không tải được PDF vé đã hoàn tiền (400)",C.get(B+f"/api/tickets/{tk[0]['code']}/pdf").status==400)
    ck("admin: danh sách vé thấy trạng thái REFUNDED",A.get(B+"/api/admin/tickets?q="+tk[0]["code"]).json()["items"][0]["status"]=="REFUNDED")
    # cài đặt
    ck("cài đặt không hợp lệ bị từ chối",A.put(B+"/api/admin/settings",data={"holdMinutes":0,"serviceFeePercent":50}).status==400)
    ck("lưu cài đặt",A.put(B+"/api/admin/settings",data={"holdMinutes":15,"serviceFeePercent":5}).status==200)
    b2=C.post(B+"/api/bookings",data={"acceptTerms":True,"ticketTypeId":os.environ["TT_HUE"],"quantity":1}).json()["code"]; d=C.get(B+"/api/bookings/"+b2).json(); ck("đơn mới có phí dịch vụ 5% (525.000đ)",d["amountVnd"]==525000,d["amountVnd"])
    A.put(B+"/api/admin/settings",data={"holdMinutes":10,"serviceFeePercent":0})
    # check-in & staff
    ci=A.get(B+"/api/admin/checkins").json(); ck("admin: lịch sử check-in có lượt hợp lệ",any(x["result"]=="OK" for x in ci["items"]),len(ci["items"]))
    sh=S.get(B+"/api/staff/history").json(); ck("staff thấy lịch sử của mình",len(sh["items"])>=1)
    se=S.get(B+"/api/staff/events").json(); ck("staff thấy sự kiện được phân công, đã check-in >= 1",len(se)==1 and se[0]["checkedIn"]>=1,se[:1])
    st=A.get(B+"/api/admin/staff").json()[0]; ck("admin thấy Staff và phân công",len(st["events"])==1)
    rv=A.delete(B+"/api/admin/staff",data={"userId":st["id"],"eventId":st["events"][0]["id"]}); ck("thu hồi phân công",rv.status==200 and S.get(B+"/api/staff/events").json()==[])
    nt=br.new_context(); nt.add_cookies([{"name":"shotties_session","value":os.environ["TOK_STAFF"],"url":B}]); ck("Staff nhận thông báo thu hồi",any("thu hồi" in n["body"] for n in nt.request.get(B+"/api/notifications").json()["items"]))
    ck("cron nhắc sự kiện cần secret",anon.post(B+"/api/cron/remind").status==401 and anon.post(B+"/api/cron/remind",headers={"x-cron-secret":"cronsecret"}).status==200)
    # giao diện
    pg=adm.new_page(); pg.goto(B+"/admin/payments",wait_until="load"); pg.wait_for_timeout(1800); ck("trang /admin/payments hiện giao dịch và nút",pg.get_by_text(code).count()>0 and pg.get_by_text("REFUNDED").count()>0); pg.screenshot(path="/tmp/a_pay.png")
    for pth,cx in (("/admin/bookings",adm),("/admin/tickets",adm),("/admin/checkins",adm),("/admin/staff",adm),("/admin/settings",adm),("/organizer/orders",org),("/organizer/attendees",org),("/staff/events",stf),("/staff/history",stf),("/about",cu)):
        m=br.new_context(viewport={"width":390,"height":844}); m.add_cookies(list(cx.cookies())); q=m.new_page(); errs=[]; q.on("pageerror",lambda e: errs.append(str(e))); q.goto(B+pth,wait_until="load"); q.wait_for_timeout(1500)
        w=q.evaluate("document.documentElement.scrollWidth"); ck(f"{pth} mobile 390px: không tràn ngang, không lỗi JS",w<=390 and not errs,(w,errs[:1]))
    br.close()
print("TỔNG:",len(res),"kiểm tra,",len([1 for n,o in res if not o]),"lỗi",[n for n,o in res if not o])
