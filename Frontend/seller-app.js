// ⚠️ สำคัญ: ตรวจสอบเลข Address จาก Terminal ที่รัน npx hardhat run scripts/deploy.js
// หากคุณรัน npx hardhat node ใหม่ เลขนี้อาจจะเปลี่ยนไป
const CONTRACT_ADDRESS = "0x5FbDB2315678afecb367f032d93F642f64180aa3";

const ABI = [
    {
      "anonymous": false,
      "inputs": [
        {"indexed": false, "internalType": "uint256", "name": "id", "type": "uint256"},
        {"indexed": false, "internalType": "string", "name": "name", "type": "string"},
        {"indexed": false, "internalType": "uint256", "name": "price", "type": "uint256"},
        {"indexed": false, "internalType": "address", "name": "seller", "type": "address"}
      ],
      "name": "IconAdded",
      "type": "event"
    },
    {
      "anonymous": false,
      "inputs": [
        {"indexed": false, "internalType": "uint256", "name": "id", "type": "uint256"},
        {"indexed": false, "internalType": "address", "name": "buyer", "type": "address"}
      ],
      "name": "IconBought",
      "type": "event"
    },
    {
      "inputs": [{"internalType": "string", "name": "_name", "type": "string"}, {"internalType": "uint256", "name": "_price", "type": "uint256"}, {"internalType": "string", "name": "_iconURL", "type": "string"}],
      "name": "addIcon",
      "outputs": [],
      "stateMutability": "nonpayable",
      "type": "function"
    },
    {
      "inputs": [{"internalType": "uint256", "name": "_id", "type": "uint256"}],
      "name": "buyIcon",
      "outputs": [],
      "stateMutability": "payable",
      "type": "function"
    },
    {
      "inputs": [],
      "name": "getIconCount",
      "outputs": [{"internalType": "uint256", "name": "", "type": "uint256"}],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [{"internalType": "uint256", "name": "", "type": "uint256"}],
      "name": "icons",
      "outputs": [
        {"internalType": "uint256", "name": "id", "type": "uint256"},
        {"internalType": "string", "name": "name", "type": "string"},
        {"internalType": "uint256", "name": "price", "type": "uint256"},
        {"internalType": "address payable", "name": "seller", "type": "address"},
        {"internalType": "string", "name": "iconURL", "type": "string"},
        {"internalType": "bool", "name": "sold", "type": "bool"}
      ],
      "stateMutability": "view",
      "type": "function"
    }
];

let provider, signer, contract, userAddress;

const connectBtn = document.getElementById('connectBtn');
const accountDisplay = document.getElementById('account');
const messageDiv = document.getElementById('message');
const addForm = document.getElementById('addForm');

function showMessage(msg, type) {
    messageDiv.innerText = msg;
    messageDiv.className = `message ${type}`;
    messageDiv.style.display = 'block';
    setTimeout(() => { messageDiv.style.display = 'none'; }, 8000);
}

async function connectMetaMask() {
    if (!window.ethereum) {
        showMessage('❌ กรุณาติดตั้ง MetaMask!', 'error');
        return;
    }
    try {
        provider = new ethers.BrowserProvider(window.ethereum);
        
        // ตรวจสอบ Network ว่าเป็น Localhost หรือไม่
        const network = await provider.getNetwork();
        if (network.chainId !== 31337n) {
             showMessage('⚠️ กรุณาเปลี่ยนเครือข่ายใน MetaMask เป็น Localhost 8545 (ChainID 31337)', 'error');
        }

        await window.ethereum.request({ method: 'eth_requestAccounts' });
        signer = await provider.getSigner();
        userAddress = await signer.getAddress();
        
        contract = new ethers.Contract(CONTRACT_ADDRESS, ABI, signer);
        
        accountDisplay.innerText = `Wallet: ${userAddress}`;
        connectBtn.innerText = "✅ เชื่อมต่อแล้ว";
        connectBtn.style.background = "#28a745";
        
        await loadMyIcons();
    } catch (err) {
        console.error("Connection Error:", err);
        showMessage('❌ เชื่อมต่อล้มเหลว: ' + (err.reason || err.message), 'error');
    }
}

async function loadMyIcons() {
    const listDiv = document.getElementById('iconList');
    if (!contract) return;

    try {
        // ขั้นตอนนี้คือจุดที่ Log ของคุณ Error (getIconCount)
        const count = await contract.getIconCount();
        const total = Number(count);
        listDiv.innerHTML = '';
        
        let hasItem = false;
        for (let i = 1; i <= total; i++) {
            const icon = await contract.icons(i);
            if (icon.seller.toLowerCase() === userAddress.toLowerCase()) {
                hasItem = true;
                const card = document.createElement('div');
                card.className = 'icon-card';
                card.innerHTML = `
                    <div class="icon-header">
                        <div class="icon-name">${icon.name}</div>
                        <div class="icon-price">${ethers.formatEther(icon.price)} ETH</div>
                    </div>
                    <div class="icon-info"><strong>URL:</strong> ${icon.iconURL}</div>
                    <div class="icon-status ${icon.sold ? 'status-sold' : 'status-available'}">
                        ${icon.sold ? '✅ ขายแล้ว' : '📌 พร้อมขาย'}
                    </div>
                `;
                listDiv.appendChild(card);
            }
        }
        if (!hasItem) listDiv.innerHTML = '<div style="padding:20px; color:#999">คุณยังไม่มีสินค้าที่ลงขาย</div>';
    } catch (err) {
        console.error("Load error:", err);
        // หากเกิด CALL_EXCEPTION แสดงว่าหา Contract ไม่เจอ
        if (err.code === 'CALL_EXCEPTION') {
            showMessage('❌ หา Contract ไม่เจอ! ตรวจสอบว่าได้ Deploy หรือใส่เลข Address ถูกต้องหรือไม่', 'error');
        }
    }
}

addForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!contract) { showMessage('❌ กรุณาเชื่อมต่อ MetaMask ก่อน', 'error'); return; }
    
    const name = document.getElementById('name').value;
    const price = document.getElementById('price').value;
    const url = document.getElementById('url').value;

    try {
        showMessage('⏳ กำลังเพิ่มไอคอน...', 'success');
        const priceInWei = ethers.parseEther(price);
        const tx = await contract.addIcon(name, priceInWei, url);
        await tx.wait();
        
        showMessage('✅ เพิ่มไอคอนสำเร็จ!', 'success');
        addForm.reset();
        await loadMyIcons();
    } catch (err) {
        console.error("Add error:", err);
        showMessage('❌ เพิ่มไม่สำเร็จ: ' + (err.reason || err.message), 'error');
    }
});

connectBtn.addEventListener('click', connectMetaMask);