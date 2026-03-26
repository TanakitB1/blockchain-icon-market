// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract IconMarketplace {
    // 1. สร้างโครงสร้างข้อมูล Icon [cite: 19, 20]
    struct Icon {
        uint id;           // [cite: 21]
        string name;       // [cite: 22]
        uint price;        // [cite: 23]
        address payable seller; // [cite: 24]
        string iconURL;    // [cite: 25]
        bool sold;         // [cite: 26]
    }

    // 2. ตัวแปรเก็บข้อมูล [cite: 27]
    uint public iconCount = 0;
    mapping(uint => Icon) public icons;

    // 6. เพิ่ม Event (สำหรับแจ้งเตือนเมื่อมีกิจกรรม) [cite: 38]
    event IconAdded(uint id, string name, uint price, address seller);
    event IconBought(uint id, address buyer);

    // 3. ฟังก์ชันเพิ่มไอคอน [cite: 28]
    function addIcon(string memory _name, uint _price, string memory _iconURL) public {
        require(_price > 0, "Price must be greater than zero"); // [cite: 29, 30]
        require(bytes(_iconURL).length > 0, "URL cannot be empty"); // [cite: 31]

        iconCount++;
        icons[iconCount] = Icon(iconCount, _name, _price, payable(msg.sender), _iconURL, false);
        
        emit IconAdded(iconCount, _name, _price, msg.sender); // [cite: 38]
    }

    // 4. ฟังก์ชันซื้อไอคอน [cite: 32]
    function buyIcon(uint _id) public payable {
        Icon storage _icon = icons[_id];
        
        require(_id > 0 && _id <= iconCount, "Invalid icon ID");
        require(msg.value == _icon.price, "Please send the correct amount of ETH"); // [cite: 33, 34]
        require(!_icon.sold, "Icon already sold"); // [cite: 35]
        require(msg.sender != _icon.seller, "Seller cannot buy their own icon"); // [cite: 36]

        // 5. โอนเงินให้ผู้ขาย [cite: 37]
        _icon.seller.transfer(msg.value);

        _icon.sold = true;
        emit IconBought(_id, msg.sender); // [cite: 38]
    }
}