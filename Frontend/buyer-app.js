// ⚠️ สำคัญ: ต้องใช้เลข Contract Address เดียวกันกับในไฟล์ seller-app.js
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
      "name": "iconCount", // ✅ แก้ตรงนี้แล้ว (จาก getIconCount เป็น iconCount)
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

let provider;
let signer;
let contract;
let userAddress;

const connectBtn = document.getElementById('connectBtn');
const accountDisplay = document.getElementById('account');
const messageDiv = document.getElementById('message');

function showMessage(msg, type) {
    messageDiv.innerText = msg;
    messageDiv.className = `message ${type}`;
    messageDiv.style.display = 'block';
    setTimeout(() => { messageDiv.style.display = 'none'; }, 8000); // แสดงนานขึ้นเพื่อให้เห็นชัดๆ
}

window.addEventListener('load', async () => {
    // โหลดข้อมูลเบื้องต้นถ้ามี provider (เผื่อต่อกระเป๋าค้างไว้)
    if (window.ethereum) {
        provider = new ethers.BrowserProvider(window.ethereum);
        const accounts = await provider.listAccounts();
        if (accounts.length > 0) {
            await connectMetaMask();
        }
    }
});

async function connectMetaMask() {
    if (!window.ethereum) {
        showMessage('❌ กรุณาติดตั้ง MetaMask!', 'error');
        return;
    }

    try {
        provider = new ethers.BrowserProvider(window.ethereum);
        
        // ตรวจสอบ Network ว่าเป็น Localhost 8545 หรือไม่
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
        
        console.log("Connected to:", userAddress);
        
        // เมื่อต่อเสร็จแล้ว ให้โหลดข้อมูลทันที
        await loadIcons();
        
    } catch (err) {
        console.error("Connection Error:", err);
        showMessage('❌ การเชื่อมต่อล้มเหลว: ' + (err.reason || err.message), 'error');
    }
}

async function loadIcons() {
    const listDiv = document.getElementById('iconList');
    if (!contract) {
        listDiv.innerHTML = '<div class="empty-state">กรุณาเชื่อมต่อ MetaMask เพื่อดูสินค้า</div>';
        return;
    }

    try {
        const count = await contract.iconCount(); // ✅ แก้ตรงนี้แล้ว (จาก getIconCount เป็น iconCount)
        const total = Number(count);
        
        if (total === 0) {
            listDiv.innerHTML = '<div class="empty-state">ยังไม่มีไอคอนวางขายในขณะนี้</div>';
            return;
        }

        listDiv.innerHTML = '';
        for (let i = 1; i <= total; i++) {
            const icon = await contract.icons(i);
            const card = document.createElement('div');
            card.className = 'icon-card';
            
            let content = `
                <div class="icon-header">
                    <div class="icon-name">${icon.name}</div>
                    <div class="icon-price">${ethers.formatEther(icon.price)} ETH</div>
                </div>
            `;

            if (icon.sold) {
                content += `
                    <div class="icon-status status-sold">✅ ขายแล้ว</div>
                    <div class="icon-info">
                        <strong>ลิงก์ดาวน์โหลด:</strong><br>
                        <a href="${icon.iconURL}" target="_blank" class="download-link">🔗 คลิกเพื่อดาวน์โหลด</a>
                    </div>
                `;
            } else {
                // เช็คว่าเป็นคนขายเองหรือไม่
                const isSeller = icon.seller.toLowerCase() === userAddress.toLowerCase();
                content += `
                    <div class="icon-status status-available">📌 พร้อมขาย</div>
                    <button class="buy-btn" onclick="buyIcon(${icon.id}, '${icon.price}')" ${isSeller ? 'disabled title="คุณไม่สามารถซื้อของตัวเองได้"' : ''}>
                        ${isSeller ? '🚫 สินค้าของคุณ' : '🛒 ซื้อไอคอน'}
                    </button>
                `;
            }
            
            card.innerHTML = content;
            listDiv.appendChild(card);
        }
    } catch (err) {
        console.error("Load error:", err);
        // เพิ่มการดักจับ Error กรณีหา Contract ไม่เจอ (แบบเดียวกับฝั่งคนขาย)
        if (err.code === 'CALL_EXCEPTION') {
            listDiv.innerHTML = '<div class="empty-state" style="color:#d9534f; font-weight:bold;">❌ หา Contract ไม่เจอ! กรุณาตรวจสอบเลข CONTRACT_ADDRESS หรือเครือข่าย MetaMask</div>';
            showMessage('❌ หา Contract ไม่เจอ! เช็คเลข Address หรือเครือข่าย Localhost', 'error');
        } else {
            listDiv.innerHTML = '<div class="empty-state">❌ เกิดข้อผิดพลาดในการโหลด: ' + err.message + '</div>';
        }
    }
}

window.buyIcon = async (id, price) => {
    if (!contract || !signer) {
        showMessage('❌ กรุณาเชื่อมต่อ MetaMask ก่อน', 'error');
        return;
    }
    
    try {
        showMessage('⏳ กำลังดำเนินการซื้อ...', 'success');
        const tx = await contract.buyIcon(id, { value: BigInt(price) });
        await tx.wait();
        
        showMessage('✅ ซื้อสำเร็จ! คุณได้รับสิทธิ์เข้าถึงลิงก์แล้ว', 'success');
        await loadIcons(); // รีโหลดเพื่อโชว์ลิงก์
    } catch (err) {
        console.error("Buy error:", err);
        if (err.message.includes("Seller cannot buy") || err.message.includes("Buyer cannot be the seller")) {
            showMessage('❌ คุณไม่สามารถซื้อไอคอนของตัวเองได้!', 'error');
        } else {
            showMessage('❌ ซื้อไม่สำเร็จ: ' + (err.reason || err.message), 'error');
        }
    }
}

connectBtn.addEventListener('click', connectMetaMask);