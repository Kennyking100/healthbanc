import CryptoJS from "crypto-js";

let cryptokey = "1da4f77a96e54490";
let cryptoiv = "$9jYKuTmQ_7g&9+9";

var key = CryptoJS.enc.Utf8.parse(cryptokey);
var iv = CryptoJS.enc.Utf8.parse(cryptoiv);

// export const encryptData = (value) => {
//   const data = CryptoJS.AES.encrypt(JSON.stringify(value), key, {
//     padding: CryptoJS.pad.Pkcs7,
//     mode: CryptoJS.mode.CBC,
//     keySize: 128,
//     iv: iv,
//   }).toString(CryptoJS.format.Hex);

//   return data;
// };

export const encryptData = (
    value,
    key = "1da4f77a96e54490",
    iv = "$9jYKuTmQ_7g&9+9"
) => {
    const cipherText = CryptoJS.AES.encrypt(value, CryptoJS.enc.Utf8.parse(key), {
        mode: CryptoJS.mode.CBC,
        iv: CryptoJS.enc.Utf8.parse(iv),
        keySize: 128 / 8,
    }).toString();
    return cipherText;
};

export const decryptData = (value) => {
    if (!value) {
        // console.error("Input value is undefined or null");
        return null;
    }

    const dataHex = CryptoJS.enc.Hex.parse(value);

    let decrypted = CryptoJS.AES.decrypt({ ciphertext: dataHex }, key, {
        padding: CryptoJS.pad.Pkcs7,
        mode: CryptoJS.mode.CBC,
        keySize: 128,
        iv: iv,
    }).toString(CryptoJS.enc.Utf8);

    let parsedData;
    try {
        parsedData = JSON.parse(decrypted.trim()); // Trim whitespace before parsing
    } catch (error) {
        // console.error("Error parsing decrypted JSON:", error);
        return null; // Return null or an error indicator in case of failure
    }

    return { data: parsedData };
};
