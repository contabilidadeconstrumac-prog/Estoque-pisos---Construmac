// Simple single-file SPA using Firebase Web SDK (modular) via CDN.
// Functionality: Login, Register, Reset Password, Basic Products CRUD and Movements stored in Firestore.
// Firebase config injected from user.

import { initializeApp } from "https://www.gstatic.com/firebasejs/9.22.1/firebase-app.js";
import { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword, sendPasswordResetEmail, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/9.22.1/firebase-auth.js";
import { getFirestore, collection, addDoc, getDocs, query, where, doc, updateDoc, deleteDoc, orderBy } from "https://www.gstatic.com/firebasejs/9.22.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyAfDIBB6lcqHUVDjqp3AROQZD3CCMPfY4I",
  authDomain: "estoque-pisos---construmac.firebaseapp.com",
  projectId: "estoque-pisos---construmac"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// UI elements
const loginView = document.getElementById('login-view');
const registerView = document.getElementById('register-view');
const resetView = document.getElementById('reset-view');
const appView = document.getElementById('app-view');

const toRegister = document.getElementById('to-register');
const toReset = document.getElementById('to-reset');
const toLoginFromReg = document.getElementById('to-login-from-reg');
const toLoginFromReset = document.getElementById('to-login-from-reset');

const btnLogin = document.getElementById('btn-login');
const btnRegister = document.getElementById('btn-register');
const btnReset = document.getElementById('btn-reset');
const btnLogout = document.getElementById('btn-logout');

const loginEmail = document.getElementById('login-email');
const loginPassword = document.getElementById('login-password');
const regEmail = document.getElementById('reg-email');
const regPassword = document.getElementById('reg-password');
const resetEmail = document.getElementById('reset-email');

const userEmailSpan = document.getElementById('user-email');

// Products UI
const prodName = document.getElementById('prod-name');
const prodQty = document.getElementById('prod-qty');
const prodLocation = document.getElementById('prod-location');
const prodPrice = document.getElementById('prod-price');
const btnAddProd = document.getElementById('btn-add-prod');

const productsTbody = document.getElementById('products-tbody');

const filterName = document.getElementById('filter-name');
const filterLocation = document.getElementById('filter-location');
const btnApplyFilters = document.getElementById('btn-apply-filters');
const btnClearFilters = document.getElementById('btn-clear-filters');

const movType = document.getElementById('mov-type');
const movProd = document.getElementById('mov-prod');
const movQty = document.getElementById('mov-qty');
const btnAddMov = document.getElementById('btn-add-mov');

function showView(name) {
  loginView.classList.add('hidden');
  registerView.classList.add('hidden');
  resetView.classList.add('hidden');
  appView.classList.add('hidden');

  if (name === 'login') loginView.classList.remove('hidden');
  if (name === 'register') registerView.classList.remove('hidden');
  if (name === 'reset') resetView.classList.remove('hidden');
  if (name === 'app') appView.classList.remove('hidden');
}

toRegister.addEventListener('click', ()=> showView('register'));
toReset.addEventListener('click', ()=> showView('reset'));
toLoginFromReg.addEventListener('click', ()=> showView('login'));
toLoginFromReset.addEventListener('click', ()=> showView('login'));

btnLogin.addEventListener('click', async ()=> {
  try {
    await signInWithEmailAndPassword(auth, loginEmail.value, loginPassword.value);
    // successful -> onAuthStateChanged will handle view switch
  } catch (err) {
    document.getElementById('login-msg').innerText = 'Erro: ' + err.message;
  }
});

btnRegister.addEventListener('click', async ()=> {
  try {
    await createUserWithEmailAndPassword(auth, regEmail.value, regPassword.value);
  } catch (err) {
    document.getElementById('reg-msg').innerText = 'Erro: ' + err.message;
  }
});

btnReset.addEventListener('click', async ()=> {
  try {
    await sendPasswordResetEmail(auth, resetEmail.value);
    document.getElementById('reset-msg').innerText = 'Email de redefinição enviado.';
  } catch (err) {
    document.getElementById('reset-msg').innerText = 'Erro: ' + err.message;
  }
});

btnLogout.addEventListener('click', async ()=> {
  await signOut(auth);
});

// Firestore functions
const produtosCol = collection(db, 'produtos');
const movimentacoesCol = collection(db, 'movimentacoes');

async function addProduct() {
  const name = prodName.value.trim();
  const qty = parseInt(prodQty.value || '0');
  const location = prodLocation.value.trim();
  const price = parseFloat(prodPrice.value || '0');

  if (!name) return alert('Nome do produto é obrigatório.');

  await addDoc(produtosCol, {
    nome: name,
    quantidade: qty,
    localizacao: location,
    preco_venda: price,
    createdAt: Date.now()
  });
  prodName.value = '';
  prodQty.value = '';
  prodLocation.value = '';
  prodPrice.value = '';
  loadProducts();
}

btnAddProd.addEventListener('click', addProduct);

async function loadProducts(filters) {
  productsTbody.innerHTML = '';
  try {
    const q = await getDocs(produtosCol);
    q.forEach(docSnap => {
      const data = docSnap.data();
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${escapeHtml(data.nome || '')}</td>
        <td>${escapeHtml(String(data.quantidade || 0))}</td>
        <td>${escapeHtml(data.localizacao || '')}</td>
        <td>R$ ${Number((data.preco_venda||0)).toFixed(2)}</td>
        <td>
          <button class="btn-edit" data-id="${docSnap.id}">Editar</button>
          <button class="btn-delete" data-id="${docSnap.id}">Excluir</button>
          <button class="btn-copyid" data-id="${docSnap.id}">Copiar ID</button>
        </td>
      `;
      productsTbody.appendChild(tr);
    });
    attachProductButtons();
  } catch (err) {
    console.error(err);
  }
}

function attachProductButtons() {
  document.querySelectorAll('.btn-delete').forEach(btn => {
    btn.onclick = async () => {
      const id = btn.getAttribute('data-id');
      if (!confirm('Excluir este produto?')) return;
      await deleteDoc(doc(db, 'produtos', id));
      loadProducts();
    };
  });
  document.querySelectorAll('.btn-copyid').forEach(btn => {
    btn.onclick = () => {
      const id = btn.getAttribute('data-id');
      navigator.clipboard && navigator.clipboard.writeText(id);
      alert('ID copiado: ' + id);
    };
  });
  document.querySelectorAll('.btn-edit').forEach(btn => {
    btn.onclick = async () => {
      const id = btn.getAttribute('data-id');
      const newName = prompt('Novo nome do produto:');
      if (!newName) return;
      await updateDoc(doc(db, 'produtos', id), { nome: newName });
      loadProducts();
    };
  });
}

btnApplyFilters.addEventListener('click', async () => {
  const name = filterName.value.trim().toLowerCase();
  const location = filterLocation.value.trim().toLowerCase();
  // simple filter client-side
  const snapshot = await getDocs(produtosCol);
  productsTbody.innerHTML = '';
  snapshot.forEach(docSnap => {
    const data = docSnap.data();
    const matchName = !name || (data.nome || '').toLowerCase().includes(name);
    const matchLoc = !location || (data.localizacao || '').toLowerCase().includes(location);
    if (matchName && matchLoc) {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${escapeHtml(data.nome || '')}</td>
        <td>${escapeHtml(String(data.quantidade || 0))}</td>
        <td>${escapeHtml(data.localizacao || '')}</td>
        <td>R$ ${Number((data.preco_venda||0)).toFixed(2)}</td>
        <td>
          <button class="btn-edit" data-id="${docSnap.id}">Editar</button>
          <button class="btn-delete" data-id="${docSnap.id}">Excluir</button>
          <button class="btn-copyid" data-id="${docSnap.id}">Copiar ID</button>
        </td>
      `;
      productsTbody.appendChild(tr);
    }
  });
  attachProductButtons();
});

btnClearFilters.addEventListener('click', () => { filterName.value=''; filterLocation.value=''; loadProducts(); });

btnAddMov.addEventListener('click', async () => {
  const type = movType.value;
  const prodId = movProd.value.trim();
  const qty = parseInt(movQty.value || '0');
  if(!prodId) return alert('Informe o ID do produto.');
  if(!qty) return alert('Informe a quantidade.');

  await addDoc(movimentacoesCol, {
    produtoId: prodId,
    tipo: type,
    quantidade: qty,
    createdAt: Date.now()
  });

  try {
    const p = await fetchProdById(prodId);
    if (!p) return alert('Produto não encontrado.');
    const newQty = (p.quantidade || 0) + (type === 'entrada' ? qty : -qty);
    await updateDoc(doc(db, 'produtos', prodId), { quantidade: newQty });
    loadProducts();
  } catch (err) {
    console.error(err);
    alert('Erro ao registrar movimentação: ' + err.message);
  }
});

async function fetchProdById(id) {
  try {
    const snapshot = await getDocs(produtosCol);
    let found = null;
    snapshot.forEach(s => { if (s.id === id) found = s.data(); });
    return found;
  } catch (err) {
    return null;
  }
}

function escapeHtml(unsafe) {
  return String(unsafe)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

onAuthStateChanged(auth, user => {
  if (user) {
    showView('app');
    userEmailSpan.innerText = user.email || '';
    loadProducts();
  } else {
    showView('login');
  }
});

showView('login');
