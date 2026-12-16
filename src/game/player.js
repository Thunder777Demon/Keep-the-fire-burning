(function () {
    var world = document.querySelector(".world");
    var player = document.querySelector(".player");

    if (!world || !player) return;

    var keys = {};
    var x = (world.clientWidth - player.offsetWidth) / 2;
    var y = world.clientHeight * 0.17;
    var speed = 220;
    var previousTime = 0;

    function updatePosition() {
        var maxX = world.clientWidth - player.offsetWidth;
        x = Math.max(0, Math.min(x, maxX));
        var maxY = world.clientHeight * 0.46;

        x = Math.max(player.offsetWidth / 2, Math.min(x, maxX));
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