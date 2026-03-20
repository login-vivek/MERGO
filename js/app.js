/* MERGO — app.js */

let files = [];
let dragSrcIdx = null;

/* ── UTILS ── */
function fmtSize(b) {
  if (b < 1024) return b + ' B';
  if (b < 1024*1024) return (b/1024).toFixed(1) + ' KB';
  return (b/(1024*1024)).toFixed(1) + ' MB';
}
function esc(s) {
  return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
function showToast(msg, type='') {
  const t = document.getElementById('toast');
  t.textContent = msg; t.className = 'toast '+type;
  void t.offsetWidth; t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 3000);
}

/* ── STATUS ── */
function updateStatus() {
  const totalSel   = files.reduce((s,f) => s + f.selectedPages.size, 0);
  const totalBytes = files.reduce((s,f) => s + f.file.size, 0);
  document.getElementById('statFiles').textContent = files.length;
  document.getElementById('statPages').textContent = totalSel;
  document.getElementById('statSize').textContent  = fmtSize(totalBytes);

  const canMerge = files.length >= 2 && totalSel > 0;
  document.getElementById('mergeBtn').disabled = !canMerge;

  const msg = document.getElementById('statusMsg');
  if (!files.length) { msg.textContent = 'Add at least 2 PDF files to begin'; msg.className='status-msg'; }
  else if (files.length===1) { msg.textContent = 'Add at least 1 more PDF'; msg.className='status-msg'; }
  else if (!totalSel) { msg.textContent = 'Select pages — click PAGES on each file'; msg.className='status-msg'; }
  else { msg.textContent = `Ready — ${files.length} files, ${totalSel} pages selected`; msg.className='status-msg ok'; }
}

/* ── DROP ZONE ── */
const dropZone  = document.getElementById('dropZone');
const fileInput = document.getElementById('fileInput');

dropZone.addEventListener('click', e => {
  if (e.target.closest('.drop-btn') || e.target===fileInput) return;
  fileInput.click();
});
dropZone.addEventListener('dragover',  e => { e.preventDefault(); dropZone.classList.add('drag-over'); });
dropZone.addEventListener('dragleave', ()  => dropZone.classList.remove('drag-over'));
dropZone.addEventListener('drop', e => {
  e.preventDefault(); dropZone.classList.remove('drag-over');
  addFiles([...e.dataTransfer.files]);
});
fileInput.addEventListener('change', () => { addFiles([...fileInput.files]); fileInput.value=''; });

/* ── ADD FILES ── */
async function addFiles(incoming) {
  const pdfs = incoming.filter(f => f.type==='application/pdf' || f.name.endsWith('.pdf'));
  const skip = incoming.length - pdfs.length;
  if (skip > 0) showToast(`Skipped ${skip} non-PDF file(s)`, 'err');
  for (const f of pdfs) {
    const entry = { file:f, pageCount:0, selectedPages:new Set() };
    files.push(entry);
    const idx = files.length - 1;
    renderFileItem(idx);
    loadPageCount(idx);
  }
  updateStatus();
}

async function loadPageCount(idx) {
  try {
    const buf = await files[idx].file.arrayBuffer();
    const doc = await PDFLib.PDFDocument.load(buf, { ignoreEncryption:true });
    const count = doc.getPageCount();
    files[idx].pageCount = count;
    files[idx].selectedPages = new Set(Array.from({length:count},(_,i)=>i));
    refreshCard(idx);
    updateStatus();
  } catch(e) {
    console.error(e);
    files[idx].pageCount = -1;
    refreshCard(idx);
  }
}

/* ── REMOVE ── */
function removeFile(idx) {
  files.splice(idx,1);
  renderList();
  updateStatus();
}

/* ── RENDER LIST ── */
function renderList() {
  document.getElementById('fileList').innerHTML = '';
  files.forEach((_,i) => renderFileItem(i));
  document.getElementById('emptyHint').style.display = files.length ? 'none' : 'block';
}

function refreshCard(idx) { renderFileItem(idx); }

function renderFileItem(idx) {
  const list = document.getElementById('fileList');
  const existing = list.querySelector(`[data-idx="${idx}"]`);
  if (existing) existing.remove();
  document.getElementById('emptyHint').style.display = files.length ? 'none' : 'block';

  const f = files[idx];
  if (!f) return;

  const isLoading = f.pageCount === 0;
  const isError   = f.pageCount === -1;
  const pgLabel   = isLoading ? '...' : isError ? '?' : f.pageCount;
  const selCount  = f.selectedPages.size;

  const item = document.createElement('div');
  item.className = 'file-item';
  item.dataset.idx = idx;
  item.draggable = true;

  item.innerHTML = `
    <div class="file-header">
      <span class="file-handle" title="Drag to reorder">&#8942;</span>
      <span class="file-num">${String(idx+1).padStart(2,'0')}</span>
      <span class="file-icon-char">&#128196;</span>
      <div class="file-info">
        <div class="file-name">${esc(f.file.name)}</div>
        <div class="file-size">${fmtSize(f.file.size)} &middot; <span id="plabel-${idx}">${pgLabel} pages</span> &middot; <span id="slabel-${idx}">${selCount} selected</span></div>
      </div>
      <div class="file-actions">
        <button class="file-action-btn" onclick="togglePS(${idx})">PAGES</button>
        <button class="file-action-btn file-del" onclick="removeFile(${idx})">&#10005;</button>
      </div>
    </div>
    <div class="page-selector" id="ps-${idx}">
      <div class="ps-toolbar">
        <button class="ps-btn" onclick="selectAll(${idx})">Select All</button>
        <button class="ps-btn" onclick="deselectAll(${idx})">Deselect All</button>
        <span class="ps-count" id="psc-${idx}">${selCount} / ${pgLabel} selected</span>
      </div>
      <div class="page-chips" id="pc-${idx}">
        ${isLoading
          ? '<span class="ps-loading">Loading pages...</span>'
          : isError
            ? '<span class="ps-loading" style="color:var(--danger)">Could not read pages</span>'
            : renderChips(idx)}
      </div>
    </div>`;

  /* drag-to-reorder */
  item.querySelector('.file-header').addEventListener('dragstart', e => {
    dragSrcIdx = idx; item.classList.add('dragging'); e.dataTransfer.effectAllowed='move';
  });
  item.addEventListener('dragend',   () => item.classList.remove('dragging'));
  item.addEventListener('dragover',  e => { e.preventDefault(); item.classList.add('drag-target'); });
  item.addEventListener('dragleave', () => item.classList.remove('drag-target'));
  item.addEventListener('drop', e => {
    e.preventDefault(); e.stopPropagation(); item.classList.remove('drag-target');
    if (dragSrcIdx===null || dragSrcIdx===idx) return;
    const moved = files.splice(dragSrcIdx,1)[0];
    files.splice(idx,0,moved);
    dragSrcIdx = null;
    renderList(); updateStatus();
  });

  /* insert in correct position */
  const items = list.querySelectorAll('.file-item');
  if (items[idx]) list.insertBefore(item, items[idx]);
  else list.appendChild(item);
}

function renderChips(idx) {
  const f = files[idx];
  if (!f || f.pageCount<=0) return '';
  return Array.from({length:f.pageCount},(_,i) => {
    const sel = f.selectedPages.has(i) ? 'selected' : '';
    return `<div class="page-chip ${sel}" onclick="togglePage(${idx},${i})" title="Page ${i+1}">${i+1}</div>`;
  }).join('');
}

/* ── PAGE SELECTION ── */
function togglePS(idx) {
  const ps = document.getElementById(`ps-${idx}`);
  if (ps) ps.classList.toggle('open');
}

function togglePage(idx, pageIdx) {
  const f = files[idx]; if (!f) return;
  if (f.selectedPages.has(pageIdx)) f.selectedPages.delete(pageIdx);
  else f.selectedPages.add(pageIdx);

  const chip = document.querySelector(`#pc-${idx} .page-chip:nth-child(${pageIdx+1})`);
  if (chip) chip.classList.toggle('selected', f.selectedPages.has(pageIdx));

  const psc = document.getElementById(`psc-${idx}`);
  if (psc) psc.textContent = `${f.selectedPages.size} / ${f.pageCount} selected`;
  const sl = document.getElementById(`slabel-${idx}`);
  if (sl) sl.textContent = `${f.selectedPages.size} selected`;
  updateStatus();
}

function selectAll(idx) {
  const f = files[idx]; if (!f || f.pageCount<=0) return;
  f.selectedPages = new Set(Array.from({length:f.pageCount},(_,i)=>i));
  refreshCard(idx);
  setTimeout(()=>{ const ps=document.getElementById(`ps-${idx}`); if(ps) ps.classList.add('open'); },10);
  updateStatus();
}

function deselectAll(idx) {
  const f = files[idx]; if (!f) return;
  f.selectedPages.clear();
  refreshCard(idx);
  setTimeout(()=>{ const ps=document.getElementById(`ps-${idx}`); if(ps) ps.classList.add('open'); },10);
  updateStatus();
}

/* ── MERGE ── */
async function mergePDFs() {
  const totalSel = files.reduce((s,f)=>s+f.selectedPages.size,0);
  if (files.length<2 || !totalSel) return;

  const btn  = document.getElementById('mergeBtn');
  const msg  = document.getElementById('statusMsg');
  const pBar = document.getElementById('progressBar');
  const pFil = document.getElementById('progressFill');

  btn.classList.add('loading'); btn.disabled=true;
  pBar.classList.add('visible'); pFil.style.width='0%';
  msg.className='status-msg';

  try {
    const merger = await PDFLib.PDFDocument.create();
    for (let i=0; i<files.length; i++) {
      const f = files[i];
      if (!f.selectedPages.size) continue;
      pFil.style.width = Math.round((i/files.length)*88)+'%';
      msg.textContent = `Processing ${f.file.name}...`;
      const buf = await f.file.arrayBuffer();
      const src = await PDFLib.PDFDocument.load(buf,{ignoreEncryption:true});
      const idxs = Array.from(f.selectedPages).sort((a,b)=>a-b);
      const copied = await merger.copyPages(src, idxs);
      copied.forEach(p=>merger.addPage(p));
      await new Promise(r=>setTimeout(r,20));
    }
    pFil.style.width='95%'; msg.textContent='Finalizing...';
    const bytes = await merger.save();
    pFil.style.width='100%';

    const blob = new Blob([bytes],{type:'application/pdf'});
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    const name = (document.getElementById('outputName').value.trim()||'merged-document');
    a.href=url; a.download=name.endsWith('.pdf')?name:name+'.pdf';
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(()=>URL.revokeObjectURL(url),6000);

    msg.textContent=`Done — ${merger.getPageCount()} pages merged`; msg.className='status-msg ok';
    showToast('PDF merged & downloaded!','ok');
  } catch(err) {
    console.error(err);
    msg.textContent='Merge failed — check console'; msg.className='status-msg err';
    showToast('Merge failed.','err');
  } finally {
    setTimeout(()=>{ btn.classList.remove('loading'); pBar.classList.remove('visible'); pFil.style.width='0%'; updateStatus(); },1800);
  }
}

/* ── NAV ── */
window.addEventListener('scroll',()=>{
  document.getElementById('navbar').classList.toggle('scrolled',window.scrollY>40);
});
document.getElementById('hamburger').addEventListener('click',()=>{
  document.getElementById('hamburger').classList.toggle('open');
  document.getElementById('navLinks').classList.toggle('open');
});
function closeNav() {
  document.getElementById('hamburger').classList.remove('open');
  document.getElementById('navLinks').classList.remove('open');
}

updateStatus();
