const USERS_KEY = 'users';
const LOGGED_IN_USER_KEY = 'logged_in_user';
let users = JSON.parse(localStorage.getItem(USERS_KEY)) || [];
let currentUser = JSON.parse(localStorage.getItem(LOGGED_IN_USER_KEY)) || null;
let currentChatId = null;

function saveUsers() {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
  localStorage.setItem(LOGGED_IN_USER_KEY, JSON.stringify(currentUser));
}

let isLogin = true;

    function toggleAuth() {
      isLogin = !isLogin;

      const authTitle = document.getElementById("authTitle");
      const authButton = document.getElementById("authButton");
      const toggleText = document.getElementById("toggleText");
      const confirmBox = document.getElementById("confirmBox");

      if (isLogin) {
        authTitle.textContent = "Login";
        authButton.textContent = "Login";
        toggleText.innerHTML = `Don't have an account? <a href="#" onclick="toggleAuth()">Sign up</a>`;
        confirmBox.classList.add("d-none");
      } else {
        authTitle.textContent = "Sign Up";
        authButton.textContent = "Sign Up";
        toggleText.innerHTML = `Already have an account? <a href="#" onclick="toggleAuth()">Login</a>`;
        confirmBox.classList.remove("d-none");
      }
    }

function handleAuth(e) {
  e.preventDefault();
  const email = document.getElementById("email").value.trim();
  const username = document.getElementById("username").value.trim();
  const password = document.getElementById("password").value.trim();
  const confirmPassword = document.getElementById("confirmPassword").value.trim();
  const isLogin = document.getElementById("authTitle").innerText === "Login";

  const existingUser = users.find(u => u.useremail === email);

  if (!isLogin) {
    if (password !== confirmPassword) return alert("Passwords do not match.");
    if (existingUser) return alert("User already exists");

    const newUser = {
      userid: Date.now(),
      username,
      useremail: email,
      password_hash: btoa(password),
      createdat: new Date().toISOString(),
      friends: [],
      chatHistory: {}
    };
    users.push(newUser);
    saveUsers();
    alert("Account created successfully. Please log in.");
    toggleAuth(); // Switch to login mode
  } else {
    if (!existingUser || existingUser.password_hash !== btoa(password)) {
      return alert("Invalid credentials");
    }
    currentUser = existingUser;
    saveUsers();
    showChatSection();
  }
}

function showChatSection() {
  document.getElementById("authSection").classList.add("d-none");
  document.getElementById("chatSection").classList.remove("d-none");
  document.getElementById("currentUserDisplay").innerText = currentUser.username;
  loadFriends();
  populateUserList();
  setupMobileNavigation();
}

function loadFriends() {
  const friendList = document.getElementById("friendList");
  friendList.innerHTML = "";
  currentUser.friends.forEach(friendId => {
    const friend = users.find(u => u.userid === friendId);
    if (friend) {
      const friendElement = document.createElement("div");
      friendElement.className = "friend";
      friendElement.innerHTML = `
        <div class="friend-avatar">${friend.username.charAt(0).toUpperCase()}</div>
        <span class="friend-name">${friend.username}</span>
      `;
      friendElement.onclick = () => openChat(friend.userid);
      friendList.appendChild(friendElement);
    }
  });
}

function populateUserList() {
  const list = document.getElementById("userList");
  const input = document.getElementById("searchInput");
  const render = () => {
    const keyword = input.value.toLowerCase();
    list.innerHTML = "";
    users.forEach(user => {
      if (
        user.userid !== currentUser.userid &&
        !currentUser.friends.includes(user.userid) &&
        user.username.toLowerCase().includes(keyword)
      ) {
        const li = document.createElement("li");
        li.className = "list-group-item d-flex justify-content-between align-items-center";
        li.innerHTML = `${user.username} <button class='btn btn-sm btn-primary'>Add</button>`;
        li.querySelector("button").onclick = () => addFriend(user.userid);
        list.appendChild(li);
      }
    });
  };
  input.oninput = render;
  render();
}

function addFriend(friendId) {
  const friendKey = `Friend ID: ${friendId}`;
  const currentUserKey = `Friend ID: ${currentUser.userid}`;
  if (!currentUser.friends.includes(friendId)) {
    currentUser.friends.push(friendId);
    if (!currentUser.chatHistory[friendKey]) currentUser.chatHistory[friendKey] = [];

    const friend = users.find(u => u.userid === friendId);
    if (friend && !friend.friends.includes(currentUser.userid)) {
      friend.friends.push(currentUser.userid);
      if (!friend.chatHistory[currentUserKey]) friend.chatHistory[currentUserKey] = [];
    }
    saveUsers();
    loadFriends();
    populateUserList();
    bootstrap.Modal.getInstance(document.getElementById('addFriendModal')).hide();
  }
}

function openChat(friendId) {
  currentChatId = friendId;
  const friend = users.find(u => u.userid === friendId);
  const friendKey = `Friend ID: ${friendId}`;
  document.getElementById("chatHeader").innerText = `Chat with ${friend.username}`;
  const chatBox = document.getElementById("chatMessages");
  chatBox.innerHTML = "";

  const messages = currentUser.chatHistory[friendKey] || [];
  messages.forEach(msg => {
    const container = document.createElement("div");
    const isSent = msg.senderId === currentUser.userid;
    container.className = `message-container ${isSent ? 'sent-message-container' : 'received-message-container'}`;

    const bubble = document.createElement("div");
    bubble.className = `message-bubble ${isSent ? 'sent-message' : 'received-message'}`;
    bubble.innerHTML = `
      <div class="d-flex justify-content-between">
        <span class="message-text">${msg.text}</span>
        ${isSent ? `
        <div class="dropdown">
          <button class="btn btn-sm text-white" data-bs-toggle="dropdown">&#x22EE;</button>
          <ul class="dropdown-menu">
            <li><a class="dropdown-item" href="#" onclick="editMessage(${msg.messageId})">Edit</a></li>
            <li><a class="dropdown-item" href="#" onclick="deleteMessage(${msg.messageId}, false)">Delete for Me</a></li>
            <li><a class="dropdown-item text-danger" href="#" onclick="deleteMessage(${msg.messageId}, true)">Delete for Everyone</a></li>
          </ul>
        </div>` : ''}
      </div>
      <div class="timestamp">${new Date(msg.timestamp).toLocaleTimeString()}</div>`;
    container.appendChild(bubble);
    chatBox.appendChild(container);
  });
  chatBox.scrollTop = chatBox.scrollHeight;

  // For mobile view
  if (window.innerWidth <= 768) {
    document.querySelector('.sidebar').classList.remove('active');
    document.querySelector('.chat-box').classList.add('active');
    document.getElementById('overlay').classList.remove('active');
  }
}

function sendMessage(e) {
  e.preventDefault();
  const input = document.getElementById("messageInput");
  const text = input.value.trim();
  if (!text || currentChatId === null) return;

  const msg = {
    messageId: Date.now(),
    senderId: currentUser.userid,
    receiverId: currentChatId,
    text,
    timestamp: new Date().toISOString()
  };

  const friendKey = `Friend ID: ${currentChatId}`;
  const receiverKey = `Friend ID: ${currentUser.userid}`;

  if (!currentUser.chatHistory[friendKey]) currentUser.chatHistory[friendKey] = [];
  currentUser.chatHistory[friendKey].push(msg);

  const receiver = users.find(u => u.userid === currentChatId);
  if (receiver) {
    if (!receiver.chatHistory[receiverKey]) receiver.chatHistory[receiverKey] = [];
    receiver.chatHistory[receiverKey].push(msg);
  }

  saveUsers();
  input.value = "";
  openChat(currentChatId);
}

function editMessage(messageId) {
  const friendKey = `Friend ID: ${currentChatId}`;
  const receiverKey = `Friend ID: ${currentUser.userid}`;

  const chat = currentUser.chatHistory[friendKey];
  const msg = chat.find(m => m.messageId === messageId);
  const newText = prompt("Edit your message:", msg.text);
  if (newText && newText.trim()) {
    msg.text = newText.trim();
    msg.timestamp = new Date().toISOString();

    const receiver = users.find(u => u.userid === currentChatId);
    const receiverMsg = receiver.chatHistory[receiverKey].find(m => m.messageId === messageId);
    receiverMsg.text = msg.text;
    receiverMsg.timestamp = msg.timestamp;

    saveUsers();
    openChat(currentChatId);
  }
}

function deleteMessage(messageId, forEveryone = false) {
  const friendKey = `Friend ID: ${currentChatId}`;
  const receiverKey = `Friend ID: ${currentUser.userid}`;

  const removeMsg = (user, chatKey) => {
    if (!user.chatHistory[chatKey]) return;
    user.chatHistory[chatKey] = user.chatHistory[chatKey].filter(m => m.messageId !== messageId);
  };

  removeMsg(currentUser, friendKey);
  if (forEveryone) {
    const receiver = users.find(u => u.userid === currentChatId);
    removeMsg(receiver, receiverKey);
  }

  saveUsers();
  openChat(currentChatId);
}

function setupMobileNavigation() {
  const menuButton = document.getElementById('menuButton');
  const sidebar = document.querySelector('.sidebar');
  const overlay = document.getElementById('overlay');
  const backButton = document.querySelector('.back-button');
  
  if (menuButton && sidebar) {
    menuButton.addEventListener('click', () => {
      sidebar.classList.add('active');
      overlay.classList.add('active');
    });
  }
  
  if (overlay) {
    overlay.addEventListener('click', () => {
      sidebar.classList.remove('active');
      overlay.classList.remove('active');
    });
  }
  
  if (backButton) {
    backButton.addEventListener('click', () => {
      document.querySelector('.chat-box').classList.remove('active');
      document.querySelector('.sidebar').classList.add('active');
    });
  }
}

function logout() {
  currentUser = null;
  localStorage.removeItem(LOGGED_IN_USER_KEY);
  document.getElementById("authSection").classList.remove("d-none");
  document.getElementById("chatSection").classList.add("d-none");
}

// Initialize the app
if (currentUser) {
  document.getElementById("email").value = currentUser.useremail || "";
  document.getElementById("username").value = currentUser.username || "";
  showChatSection();
}