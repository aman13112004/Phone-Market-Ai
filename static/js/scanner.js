document.addEventListener("DOMContentLoaded", function () {

    Quagga.init({
        inputStream: {
            name: "Live",
            type: "LiveStream",
            target: document.querySelector('#scanner-container'),
            constraints: {
                facingMode: "environment"
            }
        },
        decoder: {
            readers: [
                "code_128_reader",
                "ean_reader",
                "ean_8_reader",
                "upc_reader",
                "code_39_reader"
            ]
        }
    }, function (err) {
        if (err) {
            console.log(err);
            alert("Camera error");
            return;
        }
        Quagga.start();
    });

    Quagga.onDetected(function (data) {
        let code = data.codeResult.code;
        document.getElementById("result").innerText = "Scanned Code: " + code;
        Quagga.stop();
        alert("Scanned: " + code);
    });
});
