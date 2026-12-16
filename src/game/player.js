(function () {
    var world = document.querySelector(".world");
    var player = document.querySelector(".player");

    if (!world || !player) return;

    var keys = {};
    var x = (world.clientWidth - player.offsetWidth) / 2;
    var y = world.clientHeight * 0.17;
    var speed = 220;
    var previousTime = 0;
    var nearbyTree = null;
    var chopProgress = 0;
    var chopDuration = 3;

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

    function updateNearbyTree() {
        var playerRect = player.getBoundingClientRect();
        var playerX = playerRect.left + playerRect.width / 2;
        var playerY = playerRect.bottom;
        var trees = world.querySelectorAll(".tree:not(.is-chopped)");
        var closestTree = null;
        var closestDistance = Infinity;

        for (var i = 0; i < trees.length; i++) {
            var treeRect = trees[i].getBoundingClientRect();
            var gapX = Math.max(
                treeRect.left - playerRect.right,
                playerRect.left - treeRect.right,
                0
            );
            var gapY = Math.max(
                treeRect.top - playerRect.bottom,
                playerRect.top - treeRect.bottom,
                0
            );
            var distance = Math.hypot(gapX, gapY);

            if (distance < closestDistance && distance <= 65) {
                closestTree = trees[i];
                closestDistance = distance;
            }
        }

        if (nearbyTree && nearbyTree !== closestTree) {
            nearbyTree.classList.remove("is-nearby");
        }

        if (closestTree) {
            closestTree.classList.add("is-nearby");
        }

        nearbyTree = closestTree;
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

    function updateChopping(delta) {
        if (!keys.c || !nearbyTree) {
            if (nearbyTree) {
                nearbyTree.classList.remove("is-chopping");
                nearbyTree.style.removeProperty("--chop-progress");
            }
            chopProgress = 0;
            return;
        }

        chopProgress += delta;
        nearbyTree.classList.add("is-chopping");
        nearbyTree.style.setProperty(
            "--chop-progress",
            Math.min(chopProgress / chopDuration, 1) * 100 + "%"
        );

        if (chopProgress >= chopDuration) {
            nearbyTree.classList.remove("is-nearby", "is-chopping");
            nearbyTree.classList.add("is-chopped");
            nearbyTree.style.removeProperty("--chop-progress");
            nearbyTree = null;
            chopProgress = 0;
        }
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
        updateNearbyTree();
        updateChopping(delta);
        requestAnimationFrame(frame);
    }

    window.addEventListener("keydown", function (event) {
        var key = event.key.toLowerCase();

        if (["w", "a", "s", "d", "c", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) {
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