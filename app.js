const get = (id) => document.getElementById(id);
const markets = [...document.querySelectorAll("[data-market]")];
const clock = new Intl.DateTimeFormat("zh-TW", {timeZone:"Asia/Taipei", dateStyle:"short", timeStyle:"medium"});
let selection = 0;

async function read(path) {
  const response = await fetch(path, {cache:"no-cache"});
  if (!response.ok) throw new Error(String(response.status));
  return response;
}

async function scan() {
  try {
    const data = await (await read("data/scan.json")).json();
    for (const [id, key] of [["pools","pools_seen"],["scored","scored"],["max","max_score"],["candidates","candidates"]]) {
      get(id).textContent = data[key] ?? "—";
    }
    const stale = Date.now() - data.timestamp * 1000 > 25 * 60 * 1000;
    const status = stale ? "快照已逾 25 分鐘" : data.feeds_ok < 8 ? "部分或全部資料源異常" : data.pools_seen === 0 ? "本輪未收到池資料" : "已載入掃描快照";
    get("scan-status").textContent = status + " · " + clock.format(new Date(data.timestamp * 1000)) + " · 資料源 " + data.feeds_ok + "/8";
  } catch {
    get("scan-status").textContent = "暫時無法讀取掃描摘要。";
  }
}

function renderReport(text) {
  const article = get("report");
  article.replaceChildren();
  let list;
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) { list = null; continue; }
    if (line.startsWith("- ")) {
      if (!list) { list = document.createElement("ul"); article.append(list); }
      const item = document.createElement("li");
      item.textContent = line.slice(2).replaceAll("**", "");
      list.append(item);
      continue;
    }
    list = null;
    const element = document.createElement(line.startsWith("#") ? "h3" : "p");
    element.textContent = line.replace(/^#+\s+/, "").replaceAll("**", "");
    article.append(element);
  }
}

async function showReport(button) {
  const request = ++selection;
  const path = "data/" + button.dataset.market + ".md";
  markets.forEach((item) => item.setAttribute("aria-pressed", String(item === button)));
  get("report-status").textContent = "正在載入…";
  get("report").replaceChildren();
  get("download").hidden = true;
  try {
    const text = await (await read(path)).text();
    if (request !== selection) return;
    renderReport(text);
    get("download").href = path;
    get("download").hidden = false;
    get("report-status").textContent = "";
  } catch {
    if (request === selection) get("report-status").textContent = "暫時無法讀取這份日報。";
  }
}

markets.forEach((button) => button.addEventListener("click", () => showReport(button)));
get("refresh").addEventListener("click", () => { scan(); showReport(markets.find((button) => button.getAttribute("aria-pressed") === "true")); });
scan();
showReport(markets[0]);
setInterval(scan, 60_000);
