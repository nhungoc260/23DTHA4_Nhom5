"""E2E đợt 2: điều khoản, giới hạn tần suất, chống CSRF theo Origin, tiêu đề bảo mật, quét QR bằng camera giả (đường jsQR). Chạy sau smoke.py (cần sự kiện 'Sự kiện thử nghiệm') và TT_HUE. Cần psql và PGPASSWORD."""
import os, subprocess, base64, io, tempfile
from PIL import Image
from playwright.sync_api import sync_playwright
B="http://localhost:3100"; res=[]
def ck(n,o,i=""): res.append((n,o)); print(("PASS " if o else "FAIL ")+n+(" | "+str(i)[:150] if i else ""))
def sql(q): return subprocess.run(["psql","-h","localhost","-U","app","shotties_test","-Atq","-c",q],capture_output=True,text=True,env=os.environ).stdout.strip()
def y4m(png_bytes,path):
    qr=Image.open(io.BytesIO(png_bytes)).convert("RGB").resize((400,400),Image.NEAREST); im=Image.new("RGB",(640,480),"white"); im.paste(qr,(120,40))
    y,cb,cr=im.convert("YCbCr").split(); cb=cb.resize((320,240)); cr=cr.resize((320,240)); frame=y.tobytes()+cb.tobytes()+cr.tobytes()
    with open(path,"wb") as f: f.write(b"YUV4MPEG2 W640 H480 F10:1 Ip A1:1 C420jpeg\n"); [f.write(b"FRAME\n"+frame) for _ in range(20)]
with sync_playwright() as p:
    br=p.chromium.launch()
    def ctx(t): c=br.new_context(); c.add_cookies([{"name":"shotties_session","value":t,"url":B}]); return c
    cs={k:ctx(os.environ["TOK_"+k]) for k in ("ADMIN","ORG","CUST","STAFF")}; A,O,C,S=[cs[k].request for k in ("ADMIN","ORG","CUST","STAFF")]; anon=br.new_context().request
    for path in ("/terms","/privacy","/refund-policy"):
        pg=cs["CUST"].new_page(); pg.goto(B+path,wait_until="load"); t=pg.inner_text("body"); ck(f"trang {path} có nội dung và cảnh báo bản mẫu","bản mẫu" in t.lower() and len(t)>500)
        if path=="/terms": ck("chân trang có liên kết Điều khoản, Bảo mật, Hoàn vé",all(x in t.lower() for x in ("điều khoản","bảo mật","hoàn vé")))
    tt=os.environ["TT_HUE"]; mk=lambda **k: C.post(B+"/api/bookings",data={"ticketTypeId":tt,"quantity":1,**k})
    r=mk(); ck("đặt vé không có acceptTerms bị từ chối, báo cần đồng ý",r.status==400 and "đồng ý" in r.text(),r.text()[:90])
    ck("acceptTerms=false bị từ chối",mk(acceptTerms=False).status==400)
    r=mk(acceptTerms=True); ck("acceptTerms=true được chấp nhận",r.status==200); code=r.json().get("code")
    ck("thời điểm đồng ý được lưu vào đơn",sql(f"select count(*) from \"Booking\" where code='{code}' and \"termsAcceptedAt\" is not null")=="1")
    # giao diện: nút Mua vé khóa tới khi tích đồng ý
    ev=[e for e in O.get(B+"/api/organizer/events").json() if e["title"]=="Sự kiện thử nghiệm"][0]; pg=cs["CUST"].new_page(); pg.goto(B+"/events/"+ev["slug"],wait_until="load"); pg.get_by_role("button",name="Mua vé").first.wait_for(timeout=15000)
    btn=pg.get_by_role("button",name="Mua vé").first; ck("chưa tích đồng ý: nút Mua vé bị khóa",btn.is_disabled())
    pg.get_by_label("Tôi đã đọc và đồng ý").check(); ck("tích đồng ý: nút Mua vé mở",not btn.is_disabled())
    # giới hạn tần suất
    codes=[anon.post(B+"/api/chat",data={"message":"có sự kiện nào ở Huế"}).status for _ in range(34)]; ck("chatbot: quá 30 yêu cầu trong 10 phút bị 429",codes[:30].count(200)==30 and 429 in codes[30:],[c for c in codes if c!=200][:3])
    up=[O.post(B+"/api/upload").status for _ in range(22)]; ck("tải ảnh: quá 20 lần mỗi giờ bị 429",429 in up and up[0] in (503,400),sorted(set(up)))
    # chống CSRF theo Origin
    ck("POST từ nguồn lạ (Origin khác) bị chặn 403",C.post(B+"/api/favorites",headers={"Origin":"https://evil.example"},data={"eventId":ev["id"]}).status==403)
    ck("POST cùng nguồn không bị chặn",C.post(B+"/api/favorites",headers={"Origin":B},data={"eventId":ev["id"]}).status==200)
    ck("webhook (miễn kiểm tra Origin) vẫn đến được lớp xác thực khóa (401)",anon.post(B+"/api/payments/sepay",headers={"Origin":"https://evil.example"},data={"id":1}).status==401)
    h=anon.get(B+"/").headers; ck("tiêu đề bảo mật",h.get("x-content-type-options")=="nosniff" and h.get("x-frame-options")=="SAMEORIGIN" and "strict-origin" in h.get("referrer-policy","") and "camera=(self)" in h.get("permissions-policy",""),dict(h) and {k:h.get(k) for k in ("x-content-type-options","x-frame-options","permissions-policy")})
    # quét QR bằng camera giả
    A.post(B+"/api/admin/assign",data={"email":"staff@test.local","eventId":ev["id"]}); c2=mk(acceptTerms=True).json()["code"]; C.post(B+"/api/payments/demo",data={"code":c2,"outcome":"success"})
    tk=[t for t in C.get(B+"/api/tickets").json() if t["event"]=="Sự kiện thử nghiệm" and t["status"]=="VALID"][0]; png=base64.b64decode(tk["qr"].split(",")[1]); tmp=os.path.join(tempfile.gettempdir(),"qr.y4m"); y4m(png,tmp)
    b2=p.chromium.launch(args=["--use-fake-device-for-media-stream","--use-fake-ui-for-media-stream","--use-file-for-fake-video-capture="+tmp]); c=b2.new_context(); c.grant_permissions(["camera"],origin=B); c.add_cookies([{"name":"shotties_session","value":os.environ["TOK_STAFF"],"url":B}])
    sp=c.new_page(); sp.add_init_script("Object.defineProperty(window,'BarcodeDetector',{value:undefined,configurable:true})")  # giả lập Safari trên iPhone: không có BarcodeDetector, buộc dùng jsQR
    sp.goto(B+"/staff",wait_until="load"); sp.wait_for_timeout(1500); has=sp.evaluate("typeof window.BarcodeDetector !== 'undefined'"); ck("giả lập iPhone: trình duyệt không có BarcodeDetector (đi đường jsQR)",has is False)
    sp.get_by_role("button",name="Quét QR bằng camera").click()
    try: sp.wait_for_function("document.body.innerText.includes('Vé hợp lệ') || document.body.innerText.includes('Từ chối')",timeout=20000)
    except Exception: pass
    sp.screenshot(path="/tmp/scan.png"); st=[t for t in C.get(B+"/api/tickets").json() if t["code"]==tk["code"]][0]["status"]
    ck("quét QR bằng camera: vé chuyển CHECKED_IN",st=="CHECKED_IN",st); ck("lịch sử Staff ghi lượt quét hợp lệ",any(x["result"]=="OK" for x in S.get(B+"/api/staff/history").json()["items"]))
    b2.close(); br.close()
print("TỔNG:",len(res),"kiểm tra,",len([1 for n,o in res if not o]),"lỗi",[n for n,o in res if not o])
