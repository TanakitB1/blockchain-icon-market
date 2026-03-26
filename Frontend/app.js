const CONTRACT_ADDRESS = "0x5FbDB2315678afecb367f032d93F642f64180aa3";
const ABI = [
    {
      "anonymous": false,
      "inputs": [
        {
          "indexed": false,
          "internalType": "uint256",
          "name": "id",
          "type": "uint256"
        },
        {
          "indexed": false,
          "internalType": "string",
          "name": "name",
          "type": "string"
        },
        {
          "indexed": false,
          "internalType": "uint256",
          "name": "price",
          "type": "uint256"
        },
        {
          "indexed": false,
          "internalType": "address",
          "name": "seller",
          "type": "address"
        }
      ],
      "name": "IconAdded",
      "type": "event"
    },
    {
      "anonymous": false,
      "inputs": [
        {
          "indexed": false,
          "internalType": "uint256",
          "name": "id",
          "type": "uint256"
        },
        {
          "indexed": false,
          "internalType": "address",
          "name": "buyer",
          "type": "address"
        }
      ],
      "name": "IconBought",
      "type": "event"
    },
    {
      "inputs": [
        {
          "internalType": "string",
          "name": "_name",
          "type": "string"
        },
        {
          "internalType": "uint256",
          "name": "_price",
          "type": "uint256"
        },
        {
          "internalType": "string",
          "name": "_iconURL",
          "type": "string"
        }
      ],
      "name": "addIcon",
      "outputs": [],
      "stateMutability": "nonpayable",
      "type": "function"
    },
    {
      "inputs": [
        {
          "internalType": "uint256",
          "name": "_id",
          "type": "uint256"
        }
      ],
      "name": "buyIcon",
      "outputs": [],
      "stateMutability": "payable",
      "type": "function"
    },
    {
      "inputs": [],
      "name": "iconCount",
      "outputs": [
        {
          "internalType": "uint256",
          "name": "",
          "type": "uint256"
        }
      ],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [
        {
          "internalType": "uint256",
          "name": "",
          "type": "uint256"
        }
      ],
      "name": "icons",
      "outputs": [
        {
          "internalType": "uint256",
          "name": "id",
          "type": "uint256"
        },
        {
          "internalType": "string",
          "name": "name",
          "type": "string"
        },
        {
          "internalType": "uint256",
          "name": "price",
          "type": "uint256"
        },
        {
          "internalType": "address payable",
          "name": "seller",
          "type": "address"
        },
        {
          "internalType": "string",
          "name": "iconURL",
          "type": "string"
        },
        {
          "internalType": "bool",
          "name": "sold",
          "type": "bool"
        }
      ],
      "stateMutability": "view",
      "type": "function"
    }
  ];

let provider, signer, contract;

async function init() {
    const connectBtn = document.getElementById('connectBtn');
    connectBtn.onclick = connectMetaMask;
    
    document.getElementById('addBtn').onclick = addIcon;
}

async function connectMetaMask() {
    if (window.ethereum) {
        try {
            provider = new ethers.BrowserProvider(window.ethereum);
            await window.ethereum.request({ method: "eth_requestAccounts" });
            signer = await provider.getSigner();
            contract = new ethers.Contract(CONTRACT_ADDRESS, ABI, signer);
            
            const address = await signer.getAddress();
            const chainId = await provider.getNetwork();
            
            console.log("✅ Connected address:", address);
            console.log("🔗 Network:", chainId);
            console.log("📝 Contract Address:", CONTRACT_ADDRESS);
            
            document.getElementById('account').innerText = `Wallet: ${address}`;
            await loadIcons();
        } catch (err) {
            console.error("❌ Connection error:", err);
            alert("เชื่อมต่อ MetaMask ล้มเหลว: " + err.message);
        }
    } else {
        alert("กรุณาติดตั้ง MetaMask!");
    }
}

async function addIcon() {
    const name = document.getElementById('name').value;
    const priceStr = document.getElementById('price').value;
    const url = document.getElementById('url').value;

    if (!name || !priceStr || !url) {
        alert("กรุณากรอกข้อมูลให้ครบ");
        return;
    }

    try {
        const price = ethers.parseEther(priceStr);
        console.log("📤 Sending addIcon:", { name, price: price.toString(), url });
        
        const tx = await contract.addIcon(name, price, url);
        console.log("⏳ Transaction hash:", tx.hash);
        
        const receipt = await tx.wait();
        console.log("✅ Transaction confirmed:", receipt);
        
        alert("เพิ่มไอคอนสำเร็จ!");
        document.getElementById('name').value = '';
        document.getElementById('price').value = '';
        document.getElementById('url').value = '';
        
        await loadIcons();
    } catch (err) {
        console.error("❌ Add error:", err);
        alert("เกิดข้อผิดพลาด: " + (err.reason || err.message || JSON.stringify(err)));
    }
}

async function loadIcons() {
    try {
        console.log("📖 Loading icons from contract...");
        const count = await contract.iconCount();
        console.log("📊 Icon count:", count.toString());
        
        const listDiv = document.getElementById('iconList');
        listDiv.innerHTML = "";

        if (count == 0) {
            listDiv.innerHTML = "<p>ยังไม่มีไอคอน กรุณาเพิ่มไอคอนใหม่</p>";
            return;
        }

        for (let i = 1; i <= count; i++) {
            const icon = await contract.icons(i);
            console.log(`Icon ${i}:`, icon);
            
            const item = document.createElement('div');
            item.className = "icon-item";
            
            const displayURL = icon.sold ? `<a href="${icon.iconURL}" target="_blank">ดาวน์โหลดไอคอน</a>` : "<i>(จะเห็นลิงก์หลังซื้อสำเร็จ)</i>";
            
            item.innerHTML = `
                <strong>${icon.name}</strong> - ราคา: ${ethers.formatEther(icon.price)} ETH <br>
                ผู้ขาย: ${icon.seller.substring(0, 6)}...${icon.seller.substring(38)} <br>
                สถานะ: ${icon.sold ? "ขายแล้ว" : "พร้อมขาย"} <br>
                ${displayURL}
                ${!icon.sold ? `<button onclick="buyIcon(${icon.id}, '${icon.price}')">ซื้อไอคอน</button>` : ""}
            `;
            listDiv.appendChild(item);
        }
    } catch (err) {
        console.error("❌ Load error:", err);
        document.getElementById('iconList').innerHTML = "<p>❌ เกิดข้อผิดพลาด: " + (err.message || err) + "</p>";
    }
}

window.buyIcon = async (id, price) => {
    try {
        console.log("💰 Buying icon:", { id, price });
        const tx = await contract.buyIcon(id, { value: BigInt(price) });
        console.log("⏳ Transaction hash:", tx.hash);
        
        const receipt = await tx.wait();
        console.log("✅ Buy confirmed:", receipt);
        
        alert("ซื้อสำเร็จ! ลิงก์ดาวน์โหลดปลดล็อกแล้ว");
        await loadIcons();
    } catch (err) {
        console.error("❌ Buy error:", err);
        alert("เกิดข้อผิดพลาด: " + (err.reason || err.message || err));
    }
}

init();