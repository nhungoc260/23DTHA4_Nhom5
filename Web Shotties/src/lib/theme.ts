export const THEME_KEY = "shotties-theme";
/** Chạy trước khi trang vẽ ra để không bị nháy màu. Mặc định là giao diện tối. */
export const THEME_SCRIPT = `try{if(localStorage.getItem("${THEME_KEY}")==="light")document.documentElement.dataset.theme="light"}catch(e){}`;
