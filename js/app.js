// Importa las funciones que necesitas de los SDKs de Firebase
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// TODO: Reemplaza esto con la configuración de tu propio proyecto de Firebase
// La encuentras en la consola de Firebase > Configuración del proyecto
const firebaseConfig = {
  apiKey: "AIzaSyB_...",
  authDomain: "monify-4a7ba.firebaseapp.com",
  projectId: "monify-4a7ba",
  storageBucket: "monify-4a7ba.firebasestorage.app",
  messagingSenderId: "954812776545",
  appId: "1:954812776545:web:52e45d10dd713d3a74ea20"
};

// Inicializa Firebase
const app = initializeApp(firebaseConfig);

// Inicializa los servicios que usarás
const auth = getAuth(app);
const db = getFirestore(app);

// --- AQUÍ COMIENZA EL RESTO DE TU CÓDIGO DE app.js ---
// (function(){ ... })();
/* App JS: maneja autenticación (localStorage) y operaciones (depositar, retirar, transferir).
   Guarda datos en localStorage con llaves:
     - monify_users : array de usuarios {username, password, fullName, balance}
     - monify_session : username actual (string)
*/

(function(){
  const LS_USERS = "monify_users_v2";
  const LS_SESSION = "monify_session_v2";

  // Inicializar: si no hay usuarios, crear demo
  function getUsers(){
    let raw = localStorage.getItem(LS_USERS);
    if(!raw){
      const demo = [{ username: "demo", password: "demo", fullName: "Usuario Demo", balance: 1250.00 }];
      localStorage.setItem(LS_USERS, JSON.stringify(demo));
      return demo;
    }
    try { return JSON.parse(raw) } catch(e){ return []; }
  }
  function saveUsers(users){
    localStorage.setItem(LS_USERS, JSON.stringify(users));
  }
  function findUser(username){
    if(!username) return null;
    return getUsers().find(u => u.username.toLowerCase() === String(username).toLowerCase());
  }
  function getCurrentUsername(){ return localStorage.getItem(LS_SESSION); }
  function getCurrentUser(){ const u = getCurrentUsername(); return u ? findUser(u) : null }

  // Auth
  window.login = function(username, password){
    const user = findUser(username);
    if(!user) throw new Error("Usuario no encontrado");
    if(user.password !== password) throw new Error("Contraseña incorrecta");
    localStorage.setItem(LS_SESSION, user.username);
  };
  window.registerUser = function({username, password, fullName}){
    if(!username || !password) throw new Error("Usuario y contraseña requeridos");
    const users = getUsers();
    if(users.some(u => u.username.toLowerCase() === username.toLowerCase())) throw new Error("El usuario ya existe");
    const u = { username, password, fullName: fullName || username, balance: 0.00 };
    users.push(u);
    saveUsers(users);
    localStorage.setItem(LS_SESSION, username);
  };
  window.logout = function(){
    localStorage.removeItem(LS_SESSION);
  };

  // Operaciones
  function updateUserBalance(username, newBalance){
    const users = getUsers();
    const idx = users.findIndex(u => u.username === username);
    if(idx === -1) throw new Error("Usuario no encontrado");
    users[idx].balance = Number(newBalance);
    saveUsers(users);
  }
  window.depositTo = function(username, amount){
    amount = Number(amount);
    if(isNaN(amount) || amount <= 0) throw new Error("Monto inválido");
    const user = findUser(username);
    if(!user) throw new Error("Usuario no encontrado");
    const newBal = Number(user.balance) + amount;
    updateUserBalance(username, newBal);
    return newBal;
  };
  window.withdrawFrom = function(username, amount){
    amount = Number(amount);
    if(isNaN(amount) || amount <= 0) throw new Error("Monto inválido");
    const user = findUser(username);
    if(!user) throw new Error("Usuario no encontrado");
    if(Number(user.balance) < amount) throw new Error("Saldo insuficiente");
    const newBal = Number(user.balance) - amount;
    updateUserBalance(username, newBal);
    return newBal;
  };
  window.transfer = function(fromUsername, toUsername, amount){
    amount = Number(amount);
    if(isNaN(amount) || amount <= 0) throw new Error("Monto inválido");
    const from = findUser(fromUsername);
    const to = findUser(toUsername);
    if(!from) throw new Error("Cuenta origen no encontrada");
    if(!to) throw new Error("Cuenta destino no encontrada");
    if(Number(from.balance) < amount) throw new Error("Saldo insuficiente");
    updateUserBalance(fromUsername, Number(from.balance) - amount);
    updateUserBalance(toUsername, Number(to.balance) + amount);
    return { from: Number(from.balance) - amount, to: Number(to.balance) + amount };
  };

  // Exponer utilidades
  window.MONIFY = {
    getUsers, saveUsers, findUser, getCurrentUser, getCurrentUsername
  };

  // Auto-redirect: si en una página privada no hay sesión, redirigir a index.html
  document.addEventListener("DOMContentLoaded", ()=>{
    const protectedPages = ["home.html","deposit.html","withdraw.html","transfer.html","logout.html"];
    const path = window.location.pathname.split("/").pop();
    if(protectedPages.includes(path)){
      if(!getCurrentUsername()){
        window.location.href = "index.html";
      }
    }
  });

})();