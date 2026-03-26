const hre = require("hardhat");

async function main() {
  console.log("กำลังเริ่ม Deploy Smart Contract...");

  // ดึง Contract "IconMarketplace" ที่เราเขียนไว้มาเตรียม Deploy
  const IconMarketplace = await hre.ethers.getContractFactory("IconMarketplace");
  
  // สั่ง Deploy
  const marketplace = await IconMarketplace.deploy();

  // รอจนกว่าการ Deploy จะเสร็จสมบูรณ์
  await marketplace.waitForDeployment();

  // ดึง Address ของ Contract ที่ Deploy สำเร็จแล้ว
  const contractAddress = await marketplace.getAddress();

  console.log("----------------------------------------------");
  console.log("✅ Deploy สำเร็จ!");
  console.log("Contract Address:", contractAddress);
  console.log("----------------------------------------------");
  
  // แนะนำ: ให้จดบันทึก Address นี้ไว้ใช้ในส่วนของ Frontend ต่อไป
}

// รันฟังก์ชัน main และจัดการ error
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});