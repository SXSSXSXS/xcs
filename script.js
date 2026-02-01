// 全局变量
let userPoints = 0; // 默认初始积分
let purchaseHistory = [];
let activationCodes = [];

// 页面加载完成后初始化
window.onload = function() {
    initApp();
};

// 初始化应用
function initApp() {
    loadUserData();
    loadActivationCodes(true); // 强制重新加载激活码
    updatePointsDisplay();
    updateHistoryDisplay();
    setupEventListeners();
}

// 加载用户数据（从本地存储）
function loadUserData() {
    const savedPoints = localStorage.getItem('userPoints');
    const savedHistory = localStorage.getItem('purchaseHistory');
    
    if (savedPoints) {
        userPoints = parseInt(savedPoints);
    }
    
    if (savedHistory) {
        purchaseHistory = JSON.parse(savedHistory);
    }
}

// 加载激活码数据
function loadActivationCodes(forceReload = false) {
    // 尝试从本地存储加载
    if (!forceReload) {
        const savedCodes = localStorage.getItem('activationCodes');
        if (savedCodes) {
            activationCodes = JSON.parse(savedCodes);
            console.log('从本地存储加载激活码，数量:', activationCodes.length);
            return;
        }
    }
    
    // 如果本地存储没有或强制重新加载，从JSON文件加载
    console.log('从JSON文件加载激活码...');
    fetch('activation_codes.json')
        .then(response => response.json())
        .then(data => {
            activationCodes = data.codes;
            console.log('从JSON文件加载激活码成功，数量:', activationCodes.length);
            saveActivationCodes();
        })
        .catch(error => {
            console.error('加载激活码失败:', error);
            // 加载失败时使用默认数据
            activationCodes = [];
        });
}

// 保存激活码数据到本地存储
function saveActivationCodes() {
    localStorage.setItem('activationCodes', JSON.stringify(activationCodes));
}

// 保存用户数据到本地存储
function saveUserData() {
    localStorage.setItem('userPoints', userPoints);
    localStorage.setItem('purchaseHistory', JSON.stringify(purchaseHistory));
}

// 更新积分显示
function updatePointsDisplay() {
    document.getElementById('user-points').textContent = userPoints;
}

// 更新购买历史显示
function updateHistoryDisplay() {
    const historyList = document.getElementById('history-list');
    historyList.innerHTML = '';
    
    if (purchaseHistory.length === 0) {
        historyList.innerHTML = '<p style="text-align: center; color: #999;">暂无购买记录</p>';
        return;
    }
    
    // 倒序显示，最新的在前面
    purchaseHistory.slice().reverse().forEach(item => {
        const historyItem = document.createElement('div');
        historyItem.className = 'history-item';
        historyItem.innerHTML = `
            <div>购买时间: ${item.time}</div>
            <div>卡密类型: ${item.type || '普通卡密'}</div>
            <div>有效期: ${item.validity || '1天'}</div>
            <div class="card-code">${item.cardCode}</div>
            <div>消耗积分: ${item.points}</div>
        `;
        historyList.appendChild(historyItem);
    });
}

// 设置事件监听器
function setupEventListeners() {
    // 关闭模态框
    document.querySelector('.close').addEventListener('click', closeModal);
    
    // 点击模态框外部关闭
    window.addEventListener('click', function(event) {
        const modal = document.getElementById('modal');
        if (event.target == modal) {
            closeModal();
        }
    });
}

// 生成随机卡密
function generateCardCode() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';
    for (let i = 0; i < 16; i++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
        if ((i + 1) % 4 === 0 && i < 15) {
            code += '-';
        }
    }
    return code;
}

// 购买卡密
function buyCard(type) {
    let price, validity;
    
    if (type === 'normal') {
        price = 20;
        validity = '1天';
    } else if (type === 'vip') {
        price = 100;
        validity = '30天';
    } else {
        alert('卡密类型错误！');
        return;
    }
    
    if (userPoints < price) {
        alert('积分不足，无法购买！');
        return;
    }
    
    // 扣减积分
    userPoints -= price;
    
    // 生成卡密
    const cardCode = generateCardCode();
    
    // 记录购买历史
    const purchaseRecord = {
        cardCode: cardCode,
        type: type === 'normal' ? '普通卡密' : 'VIP卡密',
        validity: validity,
        points: price,
        time: new Date().toLocaleString()
    };
    purchaseHistory.push(purchaseRecord);
    
    // 保存数据
    saveUserData();
    
    // 更新显示
    updatePointsDisplay();
    updateHistoryDisplay();
    
    // 显示购买成功模态框
    showSuccessModal(cardCode, type, validity);
}

// 显示成功模态框
function showSuccessModal(cardCode, type, validity) {
    const modalContent = document.querySelector('.modal-content');
    const cardTypeText = type === 'normal' ? '普通卡密' : 'VIP卡密';
    
    modalContent.innerHTML = `
        <span class="close">&times;</span>
        <h3>购买成功</h3>
        <p>卡密类型: ${cardTypeText}</p>
        <p>有效期: ${validity}</p>
        <p>您的卡密是: <span id="card-code">${cardCode}</span></p>
        <button onclick="closeModal()">确定</button>
    `;
    
    // 重新绑定关闭事件
    document.querySelector('.close').addEventListener('click', closeModal);
    document.getElementById('modal').style.display = 'block';
}

// 关闭模态框
function closeModal() {
    document.getElementById('modal').style.display = 'none';
}

// 激活码验证
function activateCode() {
    const codeInput = document.getElementById('activation-code');
    const code = codeInput.value.trim().toUpperCase();
    
    if (!code) {
        alert('请输入激活码！');
        return;
    }
    
    console.log('尝试激活的激活码:', code);
    console.log('当前激活码列表数量:', activationCodes.length);
    
    // 查找激活码
    const activationCode = activationCodes.find(item => item.code === code);
    
    if (!activationCode) {
        alert('无效的激活码！');
        codeInput.value = '';
        return;
    }
    
    if (activationCode.used) {
        alert('该激活码已被使用！');
        codeInput.value = '';
        return;
    }
    
    // 激活成功，增加积分
    userPoints += activationCode.points;
    activationCode.used = true;
    
    // 保存数据
    saveUserData();
    saveActivationCodes();
    
    // 更新显示
    updatePointsDisplay();
    
    alert(`激活成功！获得 ${activationCode.points} 积分`);
    codeInput.value = '';
}

// 重置数据（用于测试）
function resetData() {
    if (confirm('确定要重置所有数据吗？')) {
        userPoints = 0;
        purchaseHistory = [];
        // 重新加载激活码
        fetch('activation_codes.json')
            .then(response => response.json())
            .then(data => {
                activationCodes = data.codes;
                saveActivationCodes();
                saveUserData();
                updatePointsDisplay();
                updateHistoryDisplay();
                alert('数据已重置！');
            });
    }
}