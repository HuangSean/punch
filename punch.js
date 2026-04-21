const GAS_URL = "https://script.google.com/macros/s/AKfycbztzk-x775iz4THFoeAp1ukMCyRq7_7QDrV90659MBEyM7I14wdHS0XYMvBh5CvCwEy0A/exec";
let globalLat = "";
let globalLng = "";

function main() {
  liff.init({ liffId: "2009817463-2JqzwDPq" }).then(function () {
    if (!liff.isInClient()) {
      document.getElementById("status").innerText = "請使用 LINE App 開啟";
      return;
    }
    if (!liff.isLoggedIn()) {
      liff.login();
      return;
    }

    //時間
    startClock();
    
    liff.getProfile().then(profile => {
      const userId = profile.userId;
      
      // 取得公司代碼、員工編號
      renderUI(userId); 

      // 定位
      refreshGPS();
      
      // 抓 GAS 資料
      fetchUserInfo(userId);
    });

  }).catch(function (err) {
    document.getElementById("status").innerText = "初始化報錯";
    alert("LIFF Init Error: " + err.message);
  });
}

function startClock() {
  setInterval(() => {
    const now = new Date();
    const timeStr = now.toLocaleTimeString('zh-TW', { hour12: false });
    const timeElem = document.getElementById("current-time");
    if (timeElem) timeElem.innerText = timeStr;
  }, 1000);
}

function renderUI(userId) {
  const statusContainer = document.getElementById("status");
  statusContainer.innerHTML = `
    <div style="background: #fff; border-radius: 12px; padding: 15px; box-shadow: 0 2px 10px rgba(0,0,0,0.05); text-align: left;">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 15px;">
        <div style="font-size: 20px; font-weight: bold; color: #007bff;" id="current-time">--:--:--</div>
        <div style="font-size: 12px; color: #007bff; cursor:pointer;" onclick="refreshGPS()">重新定位</div>
      </div>
      
      <div style="margin-bottom: 10px;">
        <label style="font-size: 12px; color: #888;">公司代碼</label>
        <input type="text" id="cid-input" value="讀取中..." readonly style="width: 100%; border: 1px solid #ddd; background: #f8f9fa; padding: 8px; border-radius: 5px; outline: none; box-sizing: border-box;">
      </div>

      <div style="margin-bottom: 10px;">
        <label style="font-size: 12px; color: #888;">員工編號</label>
        <input type="text" id="empNo-input" value="讀取中..." readonly style="width: 100%; border: 1px solid #ddd; background: #f8f9fa; padding: 8px; border-radius: 5px; outline: none; box-sizing: border-box;">
      </div>

      <div style="margin-bottom: 20px;">
        <label style="font-size: 12px; color: #888;">座標資訊</label>
        <input type="text" id="gps-input" value="定位中..." readonly style="width: 100%; border: 1px solid #ddd; background: #f8f9fa; padding: 8px; border-radius: 5px; outline: none; box-sizing: border-box;">
      </div>

      <div style="display: flex; gap: 10px;">
        <button id="btn-on" onclick="sendMsg('上班')" disabled
          style="flex: 1; height: 50px; background: #28a745; color: white; border: none; border-radius: 8px; font-size: 16px; font-weight: bold; cursor: not-allowed; opacity: 0.5;">上班打卡</button>
        <button id="btn-off" onclick="sendMsg('下班')" disabled
          style="flex: 1; height: 50px; background: #dc3545; color: white; border: none; border-radius: 8px; font-size: 16px; font-weight: bold; cursor: not-allowed; opacity: 0.5;">下班打卡</button>
      </div>
    </div>
  `;
}

function refreshGPS() {
  const gpsInp = document.getElementById("gps-input");
  if (gpsInp) gpsInp.value = "定位中...";

  navigator.geolocation.getCurrentPosition((pos) => {
    globalLat = pos.coords.latitude;
    globalLng = pos.coords.longitude;
    
    // 💡 這裡就是關鍵：只改座標格子的值，不改網頁其他地方
    if (gpsInp) {
      gpsInp.value = globalLat + ", " + globalLng;
    }
  }, (err) => {
    if (gpsInp) gpsInp.value = "定位失敗";
    alert("定位失敗：" + err.message);
  }, { enableHighAccuracy: true });
}

function fetchUserInfo(userId) {
  const url = `${GAS_URL}?action=get_user_info&userId=${userId}`;

  fetch(url, { method: "GET", redirect: "follow" })
    .then(response => {
      if (!response.ok) throw new Error('網路回應不正常');
      return response.json();
    })
    .then(data => {
      const cidElem = document.getElementById("cid-input");
      const empElem = document.getElementById("empNo-input");

      if (cidElem) cidElem.value = data.cid || "未綁定";
      if (empElem) empElem.value = data.empNo || "未綁定";

      // 💡 檢查是否成功取得資料 (非空值且不是未綁定)
      if (data.cid && data.empNo) {
        enablePunchButtons();
      }
    })
    .catch(err => {
      console.error("抓取失敗:", err);
      if (document.getElementById("cid-input")) document.getElementById("cid-input").value = "讀取失敗";
      if (document.getElementById("empNo-input")) document.getElementById("empNo-input").value = "讀取失敗";
    });
}

function enablePunchButtons() {
  const btnOn = document.getElementById("btn-on");
  const btnOff = document.getElementById("btn-off");

  if (btnOn && btnOff) {
    btnOn.disabled = false;
    btnOn.style.opacity = "1";
    btnOn.style.cursor = "pointer";

    btnOff.disabled = false;
    btnOff.style.opacity = "1";
    btnOff.style.cursor = "pointer";
  }
}

function sendMsg(type) {
  liff.getProfile().then(function (profile) {
    var params = new URLSearchParams();
    params.append("userId", profile.userId);
    params.append("type", type);
    params.append("lat", globalLat);
    params.append("lng", globalLng);
    params.append("action", "gps_punch");

    fetch(GAS_URL, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: params.toString()
    });

    liff.closeWindow();
  }).catch(function (err) {
    alert("取得用戶資訊失敗：" + err.message);
  });
}

window.onload = main;