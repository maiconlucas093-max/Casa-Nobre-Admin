(() => {
"use strict";
const cfg=window.CASA_NOBRE_CONFIG||{};
const configured=cfg.SUPABASE_URL?.startsWith("https://") && cfg.SUPABASE_ANON_KEY && !cfg.SUPABASE_ANON_KEY.startsWith("COLE_");
const client=configured && window.supabase?.createClient ? window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY) : null;
const $=id=>document.getElementById(id);
let products=[],categories=[],editingProduct=null,editingCategory=null;
const money=v=>v===null||v===""||v===undefined?"A consultar":Number(v).toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const toast=m=>{const t=$("toast");t.textContent=m;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2600)};

function validAffiliate(url) {
  try {
    const u = new URL(url);
    const host = u.hostname.toLowerCase();

    const validHost =
      host === "meli.la" ||
      host === "mercadolivre.com.br" ||
      host.endsWith(".mercadolivre.com.br") ||
      host === "mercadolivre.com" ||
      host.endsWith(".mercadolivre.com") ||
      host === "mercadolibre.com" ||
      host.endsWith(".mercadolibre.com");

    return u.protocol === "https:" && validHost;
  } catch {
    return false;
  }
}

function setPage(name){document.querySelectorAll(".page").forEach(p=>p.classList.toggle("active",p.id==="page-"+name));document.querySelectorAll(".nav-link").forEach(b=>b.classList.toggle("active",b.dataset.page===name));$("pageTitle").textContent=({dashboard:"Visão geral",products:"Produtos",categories:"Categorias",settings:"Configurações"})[name];$("sidebar").classList.remove("open")}
document.querySelectorAll("[data-page]").forEach(b=>b.addEventListener("click",()=>setPage(b.dataset.page)));
document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>setPage(b.dataset.go)));
$("menuButton").addEventListener("click",()=>$("sidebar").classList.toggle("open"));

async function showApp(user) {
  try {
    const { data, error } = await client.rpc("is_casa_nobre_admin");

    if (error) throw error;

    if (data !== true) {
      await client.auth.signOut();
      showLogin("Esta conta não tem permissão de administrador.");
      return;
    }

    $("loginScreen").classList.add("hidden");
    $("app").classList.remove("hidden");

    $("connectionStatus").textContent = "Supabase conectado";
    $("connectionStatus").previousElementSibling.style.background = "#83b99a";

    loadData().catch(e => {
      toast("Erro ao carregar dados: " + e.message);
    });

  } catch (err) {
    await client.auth.signOut().catch(() => {});
    showLogin(
      "Não foi possível validar a permissão administrativa: " + err.message
    );
  }
}

function showLogin(msg=""){$("app").classList.add("hidden");$("loginScreen").classList.remove("hidden");$("loginMessage").textContent=msg}
async function loadData(){
 if(!client)throw new Error("Configure js/config.js com os dados do Supabase Casa Nobre.");
 const [pr,cr]=await Promise.all([client.from("products").select("*").order("created_at",{ascending:false}),client.from("categories").select("*").order("sort_order")]);
 if(pr.error)throw pr.error;if(cr.error)throw cr.error;
 products=pr.data||[];categories=cr.data||[];renderAll();
}
function renderAll(){renderProducts();renderCategories();renderStats();renderRecent();populateCategorySelects()}
function renderStats(){$("statProducts").textContent=products.length;$("statActive").textContent=products.filter(p=>p.active).length;$("statLinks").textContent=products.filter(p=>p.affiliate_url).length;$("statCategories").textContent=categories.length}
function renderRecent(){$("recentProducts").innerHTML=products.slice(0,5).map(p=>`<div class="recent-item">${p.image_url?`<img src="${esc(p.image_url)}" alt="">`:'<span class="thumb">CN</span>'}<div><strong>${esc(p.name)}</strong><small>${money(p.price)} · ${esc(p.category||"Sem categoria")}</small></div></div>`).join("")||'<p class="empty">Nenhum produto cadastrado.</p>'}
function populateCategorySelects(){const opts=categories.filter(c=>c.is_active!==false).map(c=>`<option value="${esc(c.name)}">${esc(c.name)}</option>`).join("");const current=$("productCategory").value;$("productCategory").innerHTML='<option value="">Selecione</option>'+opts;if(categories.some(c=>c.name===current))$("productCategory").value=current;const filter=$("filterCategory").value;$("filterCategory").innerHTML='<option value="">Todas as categorias</option>'+opts;if(categories.some(c=>c.name===filter))$("filterCategory").value=filter}
function renderProducts(){
 const q=$("searchProducts").value.toLocaleLowerCase("pt-BR"),cat=$("filterCategory").value,status=$("filterStatus").value;
 const list=products.filter(p=>(!cat||p.category===cat)&&(!status||String(!!p.active)===status)&&(!q||[p.name,p.brand,p.category,p.keywords].join(" ").toLocaleLowerCase("pt-BR").includes(q)));
 $("productCount").textContent=`${list.length} ${list.length===1?"produto":"produtos"}`;
 $("productsTable").innerHTML=list.map(p=>`<tr><td><div class="product-cell">${p.image_url?`<img src="${esc(p.image_url)}" alt="">`:'<span class="thumb">CN</span>'}<span><strong>${esc(p.name)}</strong><small>${esc(p.brand||"Marca não informada")}</small></span></div></td><td>${esc(p.category||"—")}</td><td>${money(p.price)}</td><td>${p.affiliate_url?'<span class="link-state">✓ Cadastrado</span>':'<span>Não informado</span>'}</td><td><span class="pill ${p.active?"":"off"}">${p.active?"Ativo":"Inativo"}</span></td><td><div class="actions"><button data-edit="${esc(p.id)}">Editar</button><button class="delete" data-delete="${esc(p.id)}">Excluir</button></div></td></tr>`).join("")||'<tr><td colspan="6" class="empty">Nenhum produto encontrado.</td></tr>';
 $("productsTable").querySelectorAll("[data-edit]").forEach(b=>b.addEventListener("click",()=>openProduct(b.dataset.edit)));
 $("productsTable").querySelectorAll("[data-delete]").forEach(b=>b.addEventListener("click",()=>deleteProduct(b.dataset.delete)));
}
["searchProducts","filterCategory","filterStatus"].forEach(id=>$(id).addEventListener(id==="searchProducts"?"input":"change",renderProducts));
$("addProduct").addEventListener("click",()=>openProduct());
function openProduct(id=null){editingProduct=id?products.find(p=>String(p.id)===String(id)):null;$("productForm").reset();populateCategorySelects();$("modalTitle").textContent=editingProduct?"Editar produto":"Cadastrar produto";$("productMessage").textContent="";
 if(editingProduct){$("productName").value=editingProduct.name||"";$("productBrand").value=editingProduct.brand||"";$("productCategory").value=editingProduct.category||"";$("productPrice").value=editingProduct.price??"";$("productActive").value=String(editingProduct.active!==false);$("productAffiliate").value=editingProduct.affiliate_url||"";$("productImageUrl").value=editingProduct.image_url||"";$("productDescription").value=editingProduct.description||"";$("productKeywords").value=editingProduct.keywords||""}
 $("productDialog").showModal()}
function closeProduct(){$("productDialog").close();editingProduct=null}
$("closeModal").addEventListener("click",closeProduct);$("cancelModal").addEventListener("click",closeProduct);
$("productForm").addEventListener("submit",async e=>{e.preventDefault();if(!client)return $("productMessage").textContent="Configure o Supabase antes de salvar.";
 const name=$("productName").value.trim(),category=$("productCategory").value,affiliate=$("productAffiliate").value.trim(),price=$("productPrice").value===""?0:Number($("productPrice").value),file=$("productImage").files[0];

 if(!name||!category||!affiliate||!validAffiliate(affiliate))return $("productMessage").textContent="Informe nome, categoria e um link HTTPS válido do Mercado Livre.";
 if(price!==null&&(!Number.isFinite(price)||price<0))return $("productMessage").textContent="Informe um preço válido.";
 if(file&&(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>5*1024*1024))return $("productMessage").textContent="A imagem deve ser JPG, PNG ou WEBP e ter até 5 MB.";
 const btn=$("saveProduct");btn.disabled=true;btn.textContent="Salvando...";
 try{
  let image=$("productImageUrl").value.trim()||editingProduct?.image_url||null;
  if(file){const ext=file.name.split(".").pop().toLowerCase(),path=`${crypto.randomUUID()}.${ext}`;const up=await client.storage.from("product-images").upload(path,file,{upsert:false,contentType:file.type});if(up.error)throw up.error;image=client.storage.from("product-images").getPublicUrl(path).data.publicUrl}
  const payload={name,brand:$("productBrand").value.trim(),category,price,active:$("productActive").value==="true",affiliate_url:affiliate,image_url:image,description:$("productDescription").value.trim(),keywords:$("productKeywords").value.trim(),updated_at:new Date().toISOString()};
  const result=editingProduct?await client.from("products").update(payload).eq("id",editingProduct.id).select().single():await client.from("products").insert(payload).select().single();
  if(result.error)throw result.error;
  await loadData();closeProduct();toast(editingProduct?"Produto atualizado.":"Produto cadastrado.");
 }catch(err){$("productMessage").textContent=err.message||"Não foi possível salvar.";console.error(err)}
 finally{btn.disabled=false;btn.textContent="Salvar produto"}
});
async function deleteProduct(id){const p=products.find(x=>String(x.id)===String(id));if(!p||!confirm(`Excluir "${p.name}"?`))return;try{const {error}=await client.from("products").delete().eq("id",id);if(error)throw error;await loadData();toast("Produto excluído.")}catch(e){toast("Erro: "+e.message)}}
function renderCategories(){$("categoriesTable").innerHTML=categories.map(c=>`<tr><td>${esc(c.icon||"◇")} &nbsp; <strong>${esc(c.name)}</strong></td><td>${Number(c.sort_order||0)}</td><td><span class="pill ${c.is_active?"":"off"}">${c.is_active?"Ativa":"Inativa"}</span></td><td><div class="actions"><button data-cat-edit="${esc(c.name)}">Editar</button><button data-cat-toggle="${esc(c.name)}">${c.is_active?"Desativar":"Ativar"}</button></div></td></tr>`).join("")||'<tr><td colspan="4" class="empty">Nenhuma categoria cadastrada.</td></tr>';
 $("categoriesTable").querySelectorAll("[data-cat-edit]").forEach(b=>b.addEventListener("click",()=>editCategory(b.dataset.catEdit)));
 $("categoriesTable").querySelectorAll("[data-cat-toggle]").forEach(b=>b.addEventListener("click",()=>toggleCategory(b.dataset.catToggle)))}
function editCategory(name){const c=categories.find(x=>x.name===name);if(!c)return;editingCategory=name;$("categoryFormTitle").textContent="Editar categoria";$("categoryName").value=c.name;$("categoryName").readOnly=true;$("categoryIcon").value=c.icon||"";$("categoryOrder").value=c.sort_order||0;$("cancelCategory").classList.remove("hidden")}
function resetCategory(){$("categoryForm").reset();$("categoryName").readOnly=false;$("categoryFormTitle").textContent="Nova categoria";$("cancelCategory").classList.add("hidden");editingCategory=null}
$("cancelCategory").addEventListener("click",resetCategory);
$("categoryForm").addEventListener("submit",async e=>{e.preventDefault();if(!client)return $("categoryMessage").textContent="Configure o Supabase antes de salvar.";const name=$("categoryName").value.trim(),payload={name,icon:$("categoryIcon").value.trim(),sort_order:Number($("categoryOrder").value),is_active:true};try{let r;if(editingCategory){delete payload.name;r=await client.from("categories").update({icon:payload.icon,sort_order:payload.sort_order}).eq("name",editingCategory)}else r=await client.from("categories").insert(payload);if(r.error)throw r.error;await loadData();resetCategory();$("categoryMessage").textContent="Categoria salva."}catch(err){$("categoryMessage").textContent=err.message}});
async function toggleCategory(name){const c=categories.find(x=>x.name===name);if(!c||!confirm(`${c.is_active?"Desativar":"Ativar"} a categoria ${name}?`))return;const {error}=await client.from("categories").update({is_active:!c.is_active}).eq("name",name);if(error)return toast(error.message);await loadData()}
$("saveSettings").addEventListener("click",()=>{localStorage.setItem("casaNobreSettings",JSON.stringify({name:$("storeName").value.trim(),description:$("storeDescription").value.trim()}));$("settingsMessage").textContent="Configurações salvas neste navegador."});
$("logoutButton").addEventListener("click",async()=>{if(client)await client.auth.signOut();showLogin("Sessão encerrada.")});
$("loginForm").addEventListener("submit",async e=>{e.preventDefault();if(!client)return showLogin("Primeiro configure a URL e a chave publicável no arquivo js/config.js.");const b=$("loginButton");b.disabled=true;b.textContent="Verificando...";try{const {data,error}=await client.auth.signInWithPassword({email:$("email").value.trim(),password:$("password").value});if(error)throw error;showApp(data.user)}catch(err){$("loginMessage").textContent=err.message==="Invalid login credentials"?"E-mail ou senha incorretos.":err.message}finally{b.disabled=false;b.textContent="Entrar no painel"}});
async function init(){const s=JSON.parse(localStorage.getItem("casaNobreSettings")||"{}");$("storeName").value=s.name||"Casa Nobre";$("storeDescription").value=s.description||"";if(!client){$("connectionStatus").textContent="Configuração pendente";showLogin("Configure js/config.js com os dados do Supabase exclusivo da Casa Nobre.");return}const {data}=await client.auth.getSession();if(data.session)showApp(data.session.user);else showLogin();client.auth.onAuthStateChange((event,session)=>{if(event==="SIGNED_OUT"||!session)showLogin()})}
init();
})();