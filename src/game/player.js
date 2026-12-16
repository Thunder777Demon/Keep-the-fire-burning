(function () {
    var world = document.querySelector(".world");
    var player = document.querySelector(".player");

    if (!world || !player) return;

    var keys = {};
    var x = (world.clientWidth - player.offsetWidth) / 2;
    var y = world.clientHeight * 0.17;
    var speed = 220;
    var previousTime = 0;

    function getTerrainTop(screenX) {
        var width = world.clientWidth;
        var height = world.clientHeight;
        var top = height * 0.54;
        var hills = [
            { left: -width * 0.12, width: width * 0.72, top: height * 0.42, height: height * 0.24 },
            { left: width * 0.10, width: width * 0.76, top: height * 0.41, height: height * 0.27 }
        ];

        for (var i = 0; i < hills.length; i++) {
            var hill = hills[i];
            var position = (screenX - (hill.left + hill.width / 2)) / (hill.width / 2);

            if (Math.abs(position) <= 1) {
                var surface = hill.top + (hill.height / 2) *
                    (1 - Math.sqrt(1 - position * position));
                top = Math.min(top, surface);
            }
        }

        return top;
    }

    function updatePosition() {
        var maxX = world.clientWidth - player.offsetWidth;
        x = Math.max(0, Math.min(x, maxX));
        var playerCenterX = x + player.offsetWidth / 2;
        var terrainTop = getTerrainTop(playerCenterX);
        var maxY = world.clientHeight - terrainTop;

        y = Math.max(0, Math.min(y, maxY));

        player.style.left = x + "px";
        player.style.bottom = y + "px";
    }

    function frame(time) {
        var delta = previousTime ? Math.min((time - previousTime) / 1000, 0.05) : 0;
        previousTime = time;

        var horizontal = 0;
        var vertical = 0;

        if(keys.a || keys.arrowleft) horizontal -= 1;
        if(keys.d || keys.arrowright) horizontal += 1;
        if (keys.w || keys.arrowup) vertical += 1;
        if (keys.s || keys.arrowdown) vertical -= 1;

        var length = Math.hypot(horizontal, vertical) || 1;
        x += (horizontal / length) * speed * delta;
        y += (vertical / length) * speed * delta;

        updatePosition();
        requestAnimationFrame(frame);
    }

    window.addEventListener("keydown", function (event) {
        var key = event.key.toLowerCase();

        if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) {
            event.preventDefault();
            keys[key] = true;
        }
    });

    window.addEventListener("keyup", function (event) {
        keys[event.key.toLowerCase()] = false;
    });

    window.addEventListener("blur", function (){
        keys = {};
    });

    window.addEventListener("resize", updatePosition);

    updatePosition();
    requestAnimationFrame(frame);
})();