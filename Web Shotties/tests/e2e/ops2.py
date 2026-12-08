"""E2E: Organizer phân công Staff (cần Admin bật), thể loại nhạc. Chạy sau smoke.py và admin.py trên cùng server/database."""
import os
from playwright.sync_api import sync_playwright
B="http://localhost:3100"; res=[]
def ck(n,o,i=""): res.append((n,o)); print(("PASS " if o else "FAIL ")+n+(" | "+str(i)[:150] if i else ""))
with sync_playwright() as p:
    br=p.chromium.launch()
    def ctx(t,w=1440): c=br.new_context(viewport={"width":w,"height":900}); c.add_cookies([{"name":"shotties_session","value":t,"url":B}]); return c
    cs={k:ctx(os.environ["TOK_"+k]) for k in ("ADMIN","ORG","ORG2","STAFF","CUST")}; A,O,O2,S,C=[cs[k].request for k in ("ADMIN","ORG","ORG2","STAFF","CUST")]
    ev=[e for e in O.get(B+"/api/organizer/events").json() if e["title"]=="Sự kiện thử nghiệm"][0]["id"]; neon=[e for e in A.get(B+"/api/admin/events").json() if e["slug"]=="neon-nights-hcm"][0]["id"]
    A.put(B+"/api/admin/settings",data={"holdMinutes":10,"serviceFeePercent":0,"organizerCanAssignStaff":False})
    ck("Admin chưa bật: Organizer phân công Staff bị từ chối (403)",O.post(B+"/api/organizer/staff",data={"eventId":ev,"email":"staff@test.local"}).status==403)
    ck("Admin bật quyền phân công",A.put(B+"/api/admin/settings",data={"holdMinutes":10,"serviceFeePercent":0,"organizerCanAssignStaff":True}).status==200 and A.get(B+"/api/admin/settings").json()["organizerCanAssignStaff"] is True)
    ck("Organizer khác không phân công vào sự kiện của người khác (404)",O2.post(B+"/api/organizer/staff",data={"eventId":ev,"email":"staff@test.local"}).status==404)
    ck("không phân công vào sự kiện không phải của mình (404)",O.post(B+"/api/organizer/staff",data={"eventId":neon,"email":"staff@test.local"}).status==404)
    ck("email chưa có vai trò Staff bị từ chối (400)",O.post(B+"/api/organizer/staff",data={"eventId":ev,"email":"cust@test.local"}).status==400)
    ck("phân công Staff vào sự kiện của mình",O.post(B+"/api/organizer/staff",data={"eventId":ev,"email":"staff@test.local"}).status==200)
    lst=O.get(B+"/api/organizer/staff").json(); ck("danh sách phân công của Organizer",len(lst["items"])==1 and lst["allowed"] is True,lst["items"][:1])
    ck("Organizer khác không thấy phân công đó",O2.get(B+"/api/organizer/staff").json()["items"]==[])
    ck("Staff thấy sự kiện được phân công",any(e["id"]==ev for e in S.get(B+"/api/staff/events").json()))
    uid=lst["items"][0]["userId"]; ck("Organizer khác không thu hồi được (không đổi gì)",O2.delete(B+"/api/organizer/staff",data={"eventId":ev,"userId":uid}).status==404 and len(O.get(B+"/api/organizer/staff").json()["items"])==1)
    ck("Organizer thu hồi phân công",O.delete(B+"/api/organizer/staff",data={"eventId":ev,"userId":uid}).status==200 and not any(e["id"]==ev for e in S.get(B+"/api/staff/events").json()))
    A.put(B+"/api/admin/settings",data={"holdMinutes":10,"serviceFeePercent":0,"organizerCanAssignStaff":False})
    # thể loại
    g=C.get(B+"/api/genres").json(); names=[x["name"] for x in g]; ck("có 8 thể loại theo đặc tả",len(g)==8 and "EDM" in names and "Music Festival" in names,names)
    edm=[x["id"] for x in g if x["name"]=="EDM"][0]; pop=[x["id"] for x in g if x["name"]=="Pop"][0]
    base={"title":"Đêm EDM Thử","city":"Đà Lạt","startsAt":"2027-06-01T12:00:00+07:00","zones":[{"name":"GA","color":"#2DA8FF","capacity":50}],"ticketTypes":[{"name":"GA","priceVnd":300000,"total":40,"zone":"GA"}]}
    ck("thể loại không tồn tại bị từ chối (400)",O.post(B+"/api/organizer/events",data=dict(base,genreId="3f2b1c9e-0000-4000-8000-000000000000")).status==400)
    cr=O.post(B+"/api/organizer/events",data=dict(base,genreId=edm)); ck("tạo sự kiện có thể loại EDM",cr.status==200); eid=cr.json()["id"]
    A.post(B+f"/api/admin/events/{eid}",data={"action":"approve"}); ck("duyệt và publish",A.post(B+f"/api/admin/events/{eid}",data={"action":"publish"}).status==200)
    def page(q,w=1440):
        pg=cs["CUST"].new_page(); pg.goto(B+"/events"+q,wait_until="load"); pg.wait_for_timeout(1300); t=pg.inner_text("main"); pg.close(); return t
    ck("/events?genre=EDM chỉ còn sự kiện EDM","Đêm EDM Thử" in page("?genre="+edm) and "Neon Nights" not in page("?genre="+edm))
    ck("/events?genre=Pop không có sự kiện nào","Không có sự kiện phù hợp" in page("?genre="+pop))
    for pth,k in (("/organizer/staff","ORG"),("/events","CUST")):
        m=ctx(os.environ["TOK_"+k]); m.new_page(); mm=br.new_context(viewport={"width":390,"height":844}); mm.add_cookies([{"name":"shotties_session","value":os.environ["TOK_"+k],"url":B}]); q=mm.new_page(); q.goto(B+pth,wait_until="load"); q.wait_for_timeout(1300)
        w=q.evaluate("document.documentElement.scrollWidth"); ck(f"{pth} mobile 390px không tràn ngang",w<=390,w)
    br.close()
print("TỔNG:",len(res),"kiểm tra,",len([1 for n,o in res if not o]),"lỗi",[n for n,o in res if not o])
