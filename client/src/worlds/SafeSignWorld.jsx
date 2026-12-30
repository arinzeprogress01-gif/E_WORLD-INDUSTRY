import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  checkSafeSignWallet,
  createSafeSignHistory,
  deleteSafeSignHistory,
  inspectSafeSignTransaction,
  isSafeSignApiConfigured,
  listSafeSignHistory,
  matchSafeSignPayment,
  refreshSafeSignLinkAnalysis,
  scanSafeSignLink,
  scanSafeSignToken,
  verifySafeSignTransaction,
} from "../api/safesign.api.js";
import { toast } from "../components/notifications/notificationStore.js";
import WorldSwitchRail from "../components/WorldSwitchRail.jsx";
import "./safesign-world.css";

const NETWORKS = [
  ["ethereum", "Ethereum"], ["base", "Base"], ["arbitrum", "Arbitrum"],
  ["polygon", "Polygon"], ["op_mainnet", "Optimism"],
  ["robinhood", "Robinhood Chain"], ["world_chain", "World Chain"],
];

const EN = {
  title:"SafeSign", subtitle:"Inspect transactions, addresses, tokens and links before you trust them.",
  overview:"Overview", verify:"Transaction verification", payment:"Payment matching", token:"Token security", link:"Link scanner", wallet:"Wallet check", guard:"Sign Guard", history:"History",
  network:"Network", txHash:"Transaction hash", expectedAmount:"Expected amount", recipient:"Expected recipient", asset:"Asset", native:"Native asset", tokenAddress:"Token contract address", url:"Website URL", walletAddress:"Wallet address", sender:"Sender address (optional)", target:"Recipient / contract address", calldata:"Transaction calldata", value:"Native value (wei)",
  verifyAction:"Verify transaction", matchAction:"Match payment", scanAction:"Scan token", scanLink:"Scan link", checkWallet:"Check wallet", inspect:"Inspect transaction", refresh:"Refresh analysis", run:"Run check", running:"Checking…", result:"Result", noResult:"Run a check to see the evidence and findings here.", historyTitle:"Your SafeSign activity", historyEmpty:"No saved SafeSign checks yet.", historyLoadError:"History could not be loaded.", historySaveError:"The scan completed, but its history could not be saved to your E-WORLD account.", historySaved:"Result saved to your E-WORLD history.", delete:"Delete", back:"Return to E-WORLD", notConfigured:"SafeSign service is not connected yet. Deploy the existing SafeSign backend, then set VITE_SAFESIGN_API_URL to its public URL and rebuild the frontend.", connectionReady:"Service URL configured", connectionMissing:"Awaiting backend URL", saved:"Saved to account history", historyUnavailable:"Sign in again or reconnect to load your saved history.", securityNote:"SafeSign provides risk intelligence, not a guarantee of safety. Never enter a seed phrase or private key. Sign Guard inspects transaction details; it does not sign or intercept transactions.", selectTool:"Choose a security check", detail:"Details", close:"Close", status:"Status", time:"Checked", noData:"No result data available.",
};
const TRANSLATIONS = {
  zh:{title:"SafeSign",subtitle:"在信任之前检查交易、地址、代币和链接。",overview:"概览",verify:"交易验证",payment:"付款匹配",token:"代币安全",link:"链接扫描",wallet:"钱包检查",guard:"签名前检查",history:"历史记录",network:"网络",txHash:"交易哈希",expectedAmount:"预期金额",recipient:"预期收款地址",asset:"资产",native:"原生资产",tokenAddress:"代币合约地址",url:"网站链接",walletAddress:"钱包地址",sender:"发送方地址（可选）",target:"接收方 / 合约地址",calldata:"交易调用数据",value:"原生资产数量（wei）",verifyAction:"验证交易",matchAction:"匹配付款",scanAction:"扫描代币",scanLink:"扫描链接",checkWallet:"检查钱包",inspect:"检查交易",refresh:"刷新分析",run:"开始检查",running:"检查中…",result:"结果",historyTitle:"SafeSign 活动",historyEmpty:"暂无已保存的检查记录。",delete:"删除",back:"返回 E-WORLD",detail:"详情",status:"状态",time:"检查时间",close:"关闭"},
  ar:{title:"SafeSign",subtitle:"افحص المعاملات والعناوين والرموز والروابط قبل الوثوق بها.",overview:"نظرة عامة",verify:"التحقق من المعاملة",payment:"مطابقة الدفع",token:"أمان الرمز",link:"فحص الروابط",wallet:"فحص المحفظة",guard:"حارس التوقيع",history:"السجل",network:"الشبكة",txHash:"معرّف المعاملة",expectedAmount:"المبلغ المتوقع",recipient:"عنوان المستلم المتوقع",asset:"الأصل",native:"الأصل الأصلي",tokenAddress:"عنوان عقد الرمز",url:"رابط الموقع",walletAddress:"عنوان المحفظة",sender:"عنوان المرسل (اختياري)",target:"عنوان المستلم / العقد",calldata:"بيانات المعاملة",value:"القيمة الأصلية (wei)",verifyAction:"تحقق من المعاملة",matchAction:"طابق الدفع",scanAction:"افحص الرمز",scanLink:"افحص الرابط",checkWallet:"افحص المحفظة",inspect:"افحص المعاملة",refresh:"تحديث التحليل",run:"بدء الفحص",running:"جارٍ الفحص…",result:"النتيجة",historyTitle:"نشاط SafeSign",historyEmpty:"لا توجد عمليات فحص محفوظة بعد.",delete:"حذف",back:"العودة إلى E-WORLD",detail:"التفاصيل",status:"الحالة",time:"وقت الفحص",close:"إغلاق"},
  fr:{title:"SafeSign",subtitle:"Vérifiez les transactions, adresses, jetons et liens avant de leur faire confiance.",overview:"Aperçu",verify:"Vérification de transaction",payment:"Correspondance de paiement",token:"Sécurité du jeton",link:"Analyse de lien",wallet:"Vérification du portefeuille",guard:"Sign Guard",history:"Historique",network:"Réseau",txHash:"Hash de transaction",expectedAmount:"Montant attendu",recipient:"Destinataire attendu",asset:"Actif",native:"Actif natif",tokenAddress:"Adresse du contrat du jeton",url:"Adresse du site",walletAddress:"Adresse du portefeuille",sender:"Adresse de l’expéditeur (facultatif)",target:"Destinataire / contrat",calldata:"Données de transaction",value:"Valeur native (wei)",verifyAction:"Vérifier la transaction",matchAction:"Comparer le paiement",scanAction:"Analyser le jeton",scanLink:"Analyser le lien",checkWallet:"Vérifier le portefeuille",inspect:"Inspecter la transaction",refresh:"Actualiser l’analyse",run:"Lancer la vérification",running:"Vérification…",result:"Résultat",historyTitle:"Activité SafeSign",historyEmpty:"Aucune vérification enregistrée.",delete:"Supprimer",back:"Retour à E-WORLD",detail:"Détails",status:"État",time:"Date du contrôle",close:"Fermer"},
  es:{title:"SafeSign",subtitle:"Comprueba transacciones, direcciones, tokens y enlaces antes de confiar en ellos.",overview:"Resumen",verify:"Verificación de transacción",payment:"Coincidencia de pago",token:"Seguridad del token",link:"Analizador de enlaces",wallet:"Comprobar cartera",guard:"Sign Guard",history:"Historial",network:"Red",txHash:"Hash de transacción",expectedAmount:"Importe esperado",recipient:"Destinatario esperado",asset:"Activo",native:"Activo nativo",tokenAddress:"Dirección del contrato del token",url:"URL del sitio",walletAddress:"Dirección de cartera",sender:"Dirección del remitente (opcional)",target:"Destinatario / contrato",calldata:"Datos de transacción",value:"Valor nativo (wei)",verifyAction:"Verificar transacción",matchAction:"Comparar pago",scanAction:"Analizar token",scanLink:"Analizar enlace",checkWallet:"Comprobar cartera",inspect:"Inspeccionar transacción",refresh:"Actualizar análisis",run:"Ejecutar comprobación",running:"Comprobando…",result:"Resultado",historyTitle:"Actividad de SafeSign",historyEmpty:"Aún no hay comprobaciones guardadas.",delete:"Eliminar",back:"Volver a E-WORLD",detail:"Detalles",status:"Estado",time:"Fecha de revisión",close:"Cerrar"},
  ig:{title:"SafeSign",subtitle:"Nyochaa azụmahịa, adreesị, token na njikọ tupu ị tụkwasị ha obi.",overview:"Nchịkọta",verify:"Nyocha azụmahịa",payment:"Ntụnyere ịkwụ ụgwọ",token:"Nchekwa token",link:"Nyocha njikọ",wallet:"Nyocha obere akpa",guard:"Nchekwa mbinye aka",history:"Akụkọ",network:"Netwọk",txHash:"Hash azụmahịa",expectedAmount:"Ego a tụrụ anya ya",recipient:"Adreesị onye nnata",asset:"Akụ",native:"Akụ netwọk",tokenAddress:"Adreesị nkwekọrịta token",url:"Adreesị weebụ",walletAddress:"Adreesị obere akpa",sender:"Adreesị onye zitere (nhọrọ)",target:"Onye nnata / nkwekọrịta",calldata:"Data azụmahịa",value:"Ego netwọk (wei)",verifyAction:"Nyochaa azụmahịa",matchAction:"Tụnyere ịkwụ ụgwọ",scanAction:"Nyochaa token",scanLink:"Nyochaa njikọ",checkWallet:"Nyochaa obere akpa",inspect:"Nyochaa azụmahịa",refresh:"Melite nyocha",run:"Malite nyocha",running:"A na-enyocha…",result:"Nsonaazụ",historyTitle:"Ihe omume SafeSign",historyEmpty:"Enweghị nyocha echekwara ugbu a.",delete:"Hichapụ",back:"Laghachi E-WORLD",detail:"Nkọwa",status:"Ọnọdụ",time:"Oge nyocha",close:"Mechie"},
  yo:{title:"SafeSign",subtitle:"Ṣàyẹ̀wò ìṣòwò, àdírẹ́sì, token àti ìjápọ̀ kí o tó gbẹ́kẹ̀ lé wọn.",overview:"Àkótán",verify:"Ìmúdájú ìṣòwò",payment:"Ìbámu ìsanwó",token:"Ààbò token",link:"Ṣàyẹ̀wò ìjápọ̀",wallet:"Ṣàyẹ̀wò àpamọ́",guard:"Ààbò ìfọwọ́sí",history:"Ìtàn",network:"Nẹ́tíwọ́ọ̀kì",txHash:"Hash ìṣòwò",expectedAmount:"Iye tí a retí",recipient:"Àdírẹ́sì olùgbà",asset:"Ohun ìní",native:"Ohun ìní nẹ́tíwọ́ọ̀kì",tokenAddress:"Àdírẹ́sì àdéhùn token",url:"URL ojú-òpó",walletAddress:"Àdírẹ́sì àpamọ́",sender:"Àdírẹ́sì olùránṣẹ́ (àṣàyàn)",target:"Olùgbà / àdéhùn",calldata:"Data ìṣòwò",value:"Iye abinibi (wei)",verifyAction:"Mú ìṣòwò dájú",matchAction:"Ṣe ìbámu ìsanwó",scanAction:"Ṣàyẹ̀wò token",scanLink:"Ṣàyẹ̀wò ìjápọ̀",checkWallet:"Ṣàyẹ̀wò àpamọ́",inspect:"Ṣàyẹ̀wò ìṣòwò",refresh:"Tún ìtúpalẹ̀ ṣe",run:"Bẹ̀rẹ̀ ìṣàyẹ̀wò",running:"Ń ṣàyẹ̀wò…",result:"Àbájáde",historyTitle:"Ìṣe SafeSign",historyEmpty:"Kò sí ìṣàyẹ̀wò tí a fipamọ́ síbẹ̀.",delete:"Pa rẹ́",back:"Padà sí E-WORLD",detail:"Àlàyé",status:"Ipò",time:"Àkókò ìṣàyẹ̀wò",close:"Pa"},
  ha:{title:"SafeSign",subtitle:"Duba ma'amaloli, adireshi, token da hanyoyin yanar gizo kafin ka amince da su.",overview:"Taƙaitawa",verify:"Tabbatar da ma'amala",payment:"Daidaita biyan kuɗi",token:"Tsaron token",link:"Binciken mahaɗi",wallet:"Duba walat",guard:"Kariyar sa hannu",history:"Tarihi",network:"Cibiyar sadarwa",txHash:"Hash na ma'amala",expectedAmount:"Adadin da ake tsammani",recipient:"Adireshin mai karɓa",asset:"Kadarar",native:"Kadarar cibiyar sadarwa",tokenAddress:"Adireshin kwangilar token",url:"Adireshin gidan yanar gizo",walletAddress:"Adireshin walat",sender:"Adireshin mai aikawa (zaɓi)",target:"Mai karɓa / kwangila",calldata:"Bayanan ma'amala",value:"Darajar asali (wei)",verifyAction:"Tabbatar da ma'amala",matchAction:"Daidaita biyan kuɗi",scanAction:"Bincika token",scanLink:"Bincika mahaɗi",checkWallet:"Duba walat",inspect:"Binciki ma'amala",refresh:"Sabunta bincike",run:"Fara dubawa",running:"Ana dubawa…",result:"Sakamako",historyTitle:"Ayyukan SafeSign",historyEmpty:"Babu tarihin dubawa da aka ajiye tukuna.",delete:"Goge",back:"Koma E-WORLD",detail:"Cikakkun bayanai",status:"Matsayi",time:"Lokacin dubawa",close:"Rufe"},
};

const TOOL_KEYS = ["verify", "payment", "token", "link", "wallet", "guard", "history"];
const NETWORK_CHAIN_IDS = { ethereum:1, base:8453, arbitrum:42161, polygon:137, op_mainnet:10, robinhood:4663, world_chain:480 };
const ACTION_LABELS = { transaction_verify:"Transaction verification", payment_match:"Payment matching", token_security:"Token security", link_scan:"Link scan", wallet_check:"Wallet check", sign_guard:"Sign Guard" };

function pretty(value) {
  if (value == null) return "—";
  if (typeof value === "string") return value;
  return JSON.stringify(value, null, 2);
}
function verdictOf(result) {
  return result?.result || result?.decision || result?.riskDecision || result?.overallRisk || result?.riskLevel || result?.verdict || result?.transactionStatus || result?.status || "Completed";
}
function toolTitle(key, t) { return ({verify:t("verify"),payment:t("payment"),token:t("token"),link:t("link"),wallet:t("wallet"),guard:t("guard")})[key]; }

export default function SafeSignWorld({ onBack, onNavigate }) {
  const { i18n } = useTranslation();
  const lang = String(i18n.language || i18n.resolvedLanguage || "en").split("-")[0];
  const t = (key) => TRANSLATIONS[lang]?.[key] || EN[key] || key;
  const [active, setActive] = useState("verify");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [resultTitle, setResultTitle] = useState("");
  const [history, setHistory] = useState([]);
  const [historyBusy, setHistoryBusy] = useState(false);
  const [expanded, setExpanded] = useState(null);
  const [form, setForm] = useState({
    network:"ethereum", transactionHash:"", expectedAmount:"", expectedRecipient:"", expectedAsset:"native",
    tokenAddress:"", url:"", walletAddress:"", from:"", to:"", data:"0x", value:"0",
  });
  const configured = isSafeSignApiConfigured();
  const isRtl = ["ar", "ur"].includes(lang);
  const networkOptions = useMemo(() => NETWORKS, []);

  const loadHistory = useCallback(async () => {
    setHistoryBusy(true);
    try { setHistory(await listSafeSignHistory({ limit: 50 })); }
    catch (error) { toast.error(error.message || "History could not be loaded."); }
    finally { setHistoryBusy(false); }
  }, []);

  useEffect(() => { loadHistory(); }, [loadHistory]);

  const update = (key, value) => setForm((previous) => ({ ...previous, [key]: value }));
  const saveResult = async (action, title, network, input, report) => {
    try {
      const item = await createSafeSignHistory({ action, title, network, input, result: report });
      setHistory((previous) => [item, ...previous.filter((entry) => entry._id !== item._id)].slice(0, 50));
      toast.success(t("historySaved"));
    } catch (error) {
      toast.error(t("historySaveError"));
    }
  };

  const run = async (event) => {
    event?.preventDefault();
    setBusy(true); setResult(null);
    try {
      let response, action, title, input, network = form.network;
      if (active === "verify") {
        input = { network, transactionHash: form.transactionHash.trim() };
        response = await verifySafeSignTransaction(input); action = "transaction_verify"; title = "Transaction verification";
      } else if (active === "payment") {
        input = { network, transactionHash: form.transactionHash.trim(), expectedAmount: form.expectedAmount.trim(), expectedRecipient: form.expectedRecipient.trim(), expectedAsset: form.expectedAsset.trim() };
        response = await matchSafeSignPayment(input); action = "payment_match"; title = "Payment matching";
      } else if (active === "token") {
        input = { network, tokenAddress: form.tokenAddress.trim() };
        response = await scanSafeSignToken(input); action = "token_security"; title = "Token security scan";
      } else if (active === "link") {
        input = { url: form.url.trim() };
        response = await scanSafeSignLink(input); action = "link_scan"; title = "Link scan"; network = "";
      } else if (active === "wallet") {
        input = { network, walletAddress: form.walletAddress.trim() };
        response = await checkSafeSignWallet(input); action = "wallet_check"; title = "Wallet security check";
      } else {
        input = { network, transaction: { from: form.from.trim() || undefined, to: form.to.trim(), data: form.data.trim() || "0x", value: form.value.trim() || "0", chainId: NETWORK_CHAIN_IDS[network] } };
        response = await inspectSafeSignTransaction(input); action = "sign_guard"; title = "Sign Guard inspection";
      }
      const report = active === "payment" ? { result: response?.result, message: response?.message, report: response?.report } : (response?.report || response);
      setResult(report); setResultTitle(title);
      await saveResult(action, title, network, input, report);
    } catch (error) {
      toast.error(error.message || "SafeSign could not complete this check.");
    } finally { setBusy(false); }
  };

  const refreshLink = async (item) => {
    const analysisId = item?.result?.analysisId || item?.result?.report?.analysisId;
    if (!analysisId) return;
    setBusy(true);
    try {
      const response = await refreshSafeSignLinkAnalysis(analysisId);
      const report = active === "payment" ? { result: response?.result, message: response?.message, report: response?.report } : (response?.report || response);
      setResult(report); setResultTitle("URL analysis update");
      await saveResult("link_scan", "URL analysis update", "", { analysisId }, report);
    } catch (error) { toast.error(error.message || "Could not refresh the URL analysis."); }
    finally { setBusy(false); }
  };

  const removeHistory = async (id) => {
    try { await deleteSafeSignHistory(id); setHistory((previous) => previous.filter((item) => item._id !== id)); toast.success("History item deleted."); }
    catch (error) { toast.error(error.message || "Could not delete this history item."); }
  };

  const fields = {
    verify: <><Field label={t("network")}><select value={form.network} onChange={(e)=>update("network",e.target.value)}>{networkOptions.map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></Field><Field label={t("txHash")}><input value={form.transactionHash} onChange={(e)=>update("transactionHash",e.target.value)} placeholder="0x…" required autoComplete="off" /></Field></>,
    payment: <><Field label={t("network")}><select value={form.network} onChange={(e)=>update("network",e.target.value)}>{networkOptions.map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></Field><Field label={t("txHash")}><input value={form.transactionHash} onChange={(e)=>update("transactionHash",e.target.value)} placeholder="0x…" required autoComplete="off" /></Field><Field label={t("expectedAmount")}><input type="text" inputMode="decimal" value={form.expectedAmount} onChange={(e)=>update("expectedAmount",e.target.value)} placeholder="0.00" required /></Field><Field label={t("recipient")}><input value={form.expectedRecipient} onChange={(e)=>update("expectedRecipient",e.target.value)} placeholder="0x…" required /></Field><Field label={t("asset")}><input value={form.expectedAsset} onChange={(e)=>update("expectedAsset",e.target.value)} placeholder={t("native")} required /></Field><p className="ss-field-note">Use <code>native</code> for the network asset or enter the ERC-20 contract address.</p></>,
    token: <><Field label={t("network")}><select value={form.network} onChange={(e)=>update("network",e.target.value)}>{networkOptions.map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></Field><Field label={t("tokenAddress")}><input value={form.tokenAddress} onChange={(e)=>update("tokenAddress",e.target.value)} placeholder="0x…" required /></Field></>,
    link: <Field label={t("url")}><input type="url" value={form.url} onChange={(e)=>update("url",e.target.value)} placeholder="https://example.com" required /></Field>,
    wallet: <><Field label={t("network")}><select value={form.network} onChange={(e)=>update("network",e.target.value)}>{networkOptions.map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></Field><Field label={t("walletAddress")}><input value={form.walletAddress} onChange={(e)=>update("walletAddress",e.target.value)} placeholder="0x…" required /></Field></>,
    guard: <><Field label={t("network")}><select value={form.network} onChange={(e)=>update("network",e.target.value)}>{networkOptions.map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></Field><Field label={t("sender")}><input value={form.from} onChange={(e)=>update("from",e.target.value)} placeholder="0x…" /></Field><Field label={t("target")}><input value={form.to} onChange={(e)=>update("to",e.target.value)} placeholder="0x…" required /></Field><Field label={t("calldata")} wide><textarea value={form.data} onChange={(e)=>update("data",e.target.value)} rows={4} spellCheck="false" /></Field><Field label={t("value")}><input value={form.value} onChange={(e)=>update("value",e.target.value)} inputMode="numeric" /></Field><p className="ss-field-note">This checks transaction details only. SafeSign does not sign or broadcast the transaction.</p></>,
  };
  const actionLabel = ({verify:t("verifyAction"),payment:t("matchAction"),token:t("scanAction"),link:t("scanLink"),wallet:t("checkWallet"),guard:t("inspect")})[active];

  return <main className="ss-world" dir={isRtl ? "rtl" : "ltr"}>
    <header className="ss-topbar"><button className="ss-back" type="button" onClick={onBack}>← {t("back")}</button><div className="ss-brand"><span className="ss-brand-mark">⬡</span><div><strong>{t("title")}</strong><small>{t("subtitle")}</small></div></div><span className={`ss-connection ${configured?"is-ready":"is-pending"}`}><i />{configured?t("connectionReady"):t("connectionMissing")}</span></header>
    <div className="ss-layout">
      <WorldSwitchRail activeId="safesign" onNavigate={(id) => id === "home" ? onBack() : onNavigate?.(id)} />
      <aside className="ss-sidebar"><div className="ss-sidebar-heading">{t("overview")}</div>{TOOL_KEYS.map((key)=><button key={key} type="button" className={`ss-nav-item ${active===key?"active":""}`} onClick={()=>{setActive(key);setResult(null);}}><span className="ss-nav-glyph">{({verify:"⌕",payment:"⇄",token:"◇",link:"↗",wallet:"◈",guard:"⬡",history:"◷"})[key]}</span>{t(key)}</button>)}<div className="ss-sidebar-foot">E-WORLD · TRUST & SAFETY</div></aside>
      <section className="ss-main">
        {active === "history" ? <><div className="ss-page-heading"><div><span>SAFE SIGN ACTIVITY</span><h1>{t("historyTitle")}</h1><p>Private to your signed-in E-WORLD account.</p></div><button type="button" className="ss-secondary" onClick={loadHistory} disabled={historyBusy}>{historyBusy?"Loading…":"Refresh"}</button></div>{historyBusy&&!history.length?<div className="ss-empty">Loading saved activity…</div>:history.length?<div className="ss-history-list">{history.map((item)=><article className="ss-history-item" key={item._id}><button type="button" className="ss-history-summary" onClick={()=>setExpanded(expanded===item._id?null:item._id)}><span className="ss-history-icon">⬡</span><span className="ss-history-copy"><strong>{item.title || ACTION_LABELS[item.action] || item.action}</strong><small>{item.network || "URL"} · {new Date(item.createdAt).toLocaleString()}</small></span><span className="ss-history-verdict">{item.verdict || verdictOf(item.result)}</span><span>{expanded===item._id?"−":"+"}</span></button>{expanded===item._id&&<div className="ss-history-detail"><pre>{pretty(item.result)}</pre><div className="ss-history-actions">{item.action==="link_scan"&&(item.result?.analysisId||item.result?.report?.analysisId)&&<button type="button" className="ss-secondary" onClick={()=>refreshLink(item)} disabled={busy}>{t("refresh")}</button>}<button type="button" className="ss-danger" onClick={()=>removeHistory(item._id)}>{t("delete")}</button></div></div>}</article>)}</div>:<div className="ss-empty">{t("historyEmpty")}</div>}</>:
        <><div className="ss-page-heading"><div><span>SAFE SIGN · SECURITY TOOLS</span><h1>{toolTitle(active,t)}</h1><p>{({verify:"Read blockchain transaction details and confirmation status.",payment:"Compare an expected payment with verified on-chain transfers.",token:"Review token contract risk indicators and authenticity signals.",link:"Submit a website URL for threat-intelligence analysis.",wallet:"Check wallet and address reputation signals.",guard:"Decode a proposed transaction and review its risk before signing."})[active]}</p></div></div>
        {!configured&&<div className="ss-setup-note"><strong>{t("connectionMissing")}</strong><p>{t("notConfigured")}</p></div>}
        <div className="ss-workspace"><form className="ss-form-panel" onSubmit={run}><div className="ss-form-heading"><span>01</span><div><strong>{toolTitle(active,t)}</strong><small>Enter the information required for this check.</small></div></div><div className="ss-fields">{fields[active]}</div><button className="ss-primary" type="submit" disabled={busy||!configured}>{busy?t("running"):actionLabel}<span>↗</span></button></form>
        <section className="ss-result-panel"><div className="ss-result-heading"><span>02</span><div><strong>{t("result")}</strong><small>{resultTitle || toolTitle(active,t)}</small></div></div>{result?<><div className="ss-result-verdict"><span>ASSESSMENT</span><strong>{verdictOf(result)}</strong><small>{t("saved")}</small></div><pre className="ss-result-json">{pretty(result)}</pre>{active==="link"&&(result.analysisId)&&<button type="button" className="ss-secondary" onClick={()=>refreshLinkAnalysisFromResult(result,refreshLink)} disabled={busy}>{t("refresh")}</button>}</>:<div className="ss-result-empty"><span>⬡</span><p>{t("noResult")}</p></div>}</section></div>
        <div className="ss-security-note"><span>ⓘ</span><p>{t("securityNote")}</p></div></>}
      </section>
    </div>
  </main>;
}

function refreshLinkAnalysisFromResult(result, refresh) {
  return refresh({ result });
}
function Field({ label, children, wide = false }) { return <label className={`ss-field ${wide?"is-wide":""}`}><span>{label}</span>{children}</label>; }
