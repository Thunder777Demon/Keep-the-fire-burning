(function () {
    var world = document.querySelector(".world");
    var player = document.querySelector(".player");

    if (!world || !player) return;

    var keys = {};
    var x = world.clientWidth * 0.35;
    var y = world.clientHeight * 0.17;
    var speed = 220;
    var previousTime = 0;
    var nearbyTree = null;
    var chopProgress = 0;
    var chopDuration = 3;
    var treeRegrowDelay = 10000;
    var branchCount = 0;
    var hoveredBranch = null;
    var carriedBranch = null;
    var treeHarvests = new WeakMap();
    var fireFuel = 100;
    var gameEnded = false;
    var fireDrainPerSecond = 0.5;
    var fireMeterFill = document.querySelector(".fire-meter_fill");
    var fireElement = document.querySelector(".fire");
    var fireMeter = document.querySelector(".fire-meter");
    var dayNightElapsed = 0;
    var dayNightCycleSeconds = 240;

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

    function isBlocked() {
        var playerRect = player.getBoundingClientRect();
        var obstacles = world.querySelectorAll(".tree:not(.is-chopped), .fire");

        for (var i = 0; i < obstacles.length; i++) {
            var obstacleRect = obstacles[i].getBoundingClientRect();

            if (
                playerRect.right > obstacleRect.left + 8 &&
                playerRect.left < obstacleRect.right - 8 &&
                playerRect.bottom > obstacleRect.top + 8 &&
                playerRect.top < obstacleRect.bottom - 8
            ) {
                return true;
            }
        }

        return false;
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
            var treeToRegrow = nearbyTree;

            treeToRegrow.classList.remove("is-nearby", "is-chopped");
            treeToRegrow.classList.add("is-chopped");
            treeToRegrow.style.removeProperty("--chop-progress");

            window.setTimeout(function () {
                treeToRegrow.classList.remove("is-chopped");
            }, treeRegrowDelay);

            dropBranches(treeToRegrow);

            nearbyTree = null;
            chopProgress = 0;
        }
    }

    function dropBranches(tree) {
        var treeRect = tree.getBoundingClientRect();
        var worldRect = world.getBoundingClientRect();
        var harvest = treeHarvests.get(tree) || 0;
        treeHarvests.set(tree, harvest + 1);

        var treeCenterX = treeRect.left - worldRect.left + treeRect.width / 2;
        var direction = treeCenterX < world.clientWidth / 2 ? 1: -1;
        var clusterShift = harvest === 0 ? 0: direction * 64;
        var offsets = [
            { x: -24, y: 0, rotation: -18 },
            { x: 0, y: 2, rotation: 8 },
            { x: 24, y: 4, rotation: 22 }
        ];

        offsets.forEach(function (offset) {
            var branch = document.createElement("div");
            branch.className = "branch";
            branchCount += 1;
            branch.dataset.branchId = "branch-" + branchCount;

            var left = treeCenterX + clusterShift + offset.x - 11;
            left = Math.max(0, Math.min(left, world.clientWidth - 22));

            branch.style.left = left + "px";
            branch.style.bottom =
                worldRect.bottom - treeRect.bottom - offset.y + "px";
            branch.style.transform = "rotate(" + offset.rotation + "deg)";

            world.appendChild(branch);
        });
    }

    function updateHoveredBranch(event) {
        if (hoveredBranch) {
            hoveredBranch.classList.remove("is-branch-hovered");
        }

        var target = event.target.closest
            ? event.target.closest(".branch")
            : null;

        hoveredBranch = target;

        if (hoveredBranch) {
            hoveredBranch.classList.add("is-branch-hovered");
        }
    }

    function grabHoveredBranch() {
        if (!hoveredBranch || carriedBranch) return;

        carriedBranch = hoveredBranch;
        carriedBranch.classList.remove("is-branch-hovered");
        carriedBranch.classList.add("is-carried");
        hoveredBranch = null;

        carriedBranch.style.position = "absolute";
        carriedBranch.style.left = "50%";
        carriedBranch.style.bottom = "55px";
        carriedBranch.style.transform = "rotate(-35deg)";
        player.appendChild(carriedBranch);
    }

    function isPlayerNearFire() {
        var fire = world.querySelector(".fire");
        if (!fire) return false;

        var playerRect = player.getBoundingClientRect();
        var fireRect = fire.getBoundingClientRect();

        var gapX = Math.max(
            fireRect.left - playerRect.right,
            playerRect.left - fireRect.right,
            0
        );
        var gapY = Math.max(
            fireRect.top - playerRect.bottom,
            playerRect.top - fireRect.bottom,
            0
        );

        return Math.hypot(gapX, gapY) <= 70;
    }

    function deliverBranchToFire() {
        if (!carriedBranch || !isPlayerNearFire()) return;
        fireFuel = Math.min(100, fireFuel + 5);

        var fire = world.querySelector(".fire");
        var fuelLog = document.createElement("span");
        fuelLog.className = "fire-fuel-log";
        fire.appendChild(fuelLog);
        fire.classList.remove("fire--fueled");
        void fire.offsetWidth;
        fire.classList.add("fire--fueled");

        window.setTimeout(function () {
            fire.classList.remove("fire--fueled");
        }, 700);

        carriedBranch.remove();
        carriedBranch = null;
    }

    function updateDayNight(delta) {
        dayNightElapsed = (dayNightElapsed + delta) % dayNightCycleSeconds;

        var nightOpacity = 0;

        if (dayNightElapsed >= 90 && dayNightElapsed < 120) {
            nightOpacity = (dayNightElapsed - 90) / 30;
        }else if (dayNightElapsed >= 120 && dayNightElapsed < 210) {
            nightOpacity = 1;
        }else if (dayNightElapsed >= 210) {
            nightOpacity = 1 - (dayNightElapsed - 210) / 30;
        }

        world.style.setProperty("--night-opacity", nightOpacity);
    }
 
    function frame(time) {
        if (gameEnded) return;
        var delta = previousTime ? Math.min((time - previousTime) / 1000, 0.05) : 0;
        previousTime = time;
        updateDayNight(delta);

        var horizontal = 0;
        var vertical = 0;

        if(keys.a || keys.arrowleft) horizontal -= 1;
        if(keys.d || keys.arrowright) horizontal += 1;
        if (keys.w || keys.arrowup) vertical += 1;
        if (keys.s || keys.arrowdown) vertical -= 1;

        var length = Math.hypot(horizontal, vertical) || 1;
        var previousX = x;
        var previousY = y;

        x += (horizontal / length) * speed * delta;
        y += (vertical / length) * speed * delta;

        updatePosition();

        if (isBlocked()) {
            x = previousX;
            y = previousY;
            updatePosition();
        }

        updateNearbyTree();
        updateChopping(delta);
        updateFireFuel(delta);
        requestAnimationFrame(frame);
    }

    function endGame() {
        if (gameEnded) return;

        gameEnded = true;
        keys = {};

        var overlay = document.createElement("div");
        overlay.className = "game-over";
        overlay.setAttribute("role", "status");

        var message = document.createElement("div");
        message.className = "game-over_content";
        message.textContent = "The fire went out";

        var restartButton = document.createElement("button");
        restartButton.className = "game-over_restart";
        restartButton.type = "button";
        restartButton.textContent = "Restart";
        restartButton.addEventListener("click", function () {
            window.location.reload();
        });

        overlay.appendChild(message);
        overlay.appendChild(restartButton);
        world.appendChild(overlay);
       }

    function updateFireFuel(delta) {
        fireFuel = Math.max(0, fireFuel - fireDrainPerSecond * delta);

        if (fireMeterFill) {
            fireMeterFill.style.width = fireFuel + "%";
        }

        if (fireMeter) {
            fireMeter.setAttribute("aria-valuenow", Math.round(fireFuel));
            fireMeter.classList.toggle("fire-meter--low", fireFuel <= 40);
            fireMeter.classList.toggle("fire-meter--critical", fireFuel <= 15);
        }

        if (fireElement) {
            fireElement.classList.toggle("fire--low", fireFuel <= 40);
            fireElement.classList.toggle("fire--critical", fireFuel <= 15);
        }

        if (fireFuel <=0) {
            endGame();
        } 
    }

    world.addEventListener("mousemove", updateHoveredBranch);

    world.addEventListener("mouseleave", function () {
        if (hoveredBranch) {
            hoveredBranch.classList.remove("is-branch-hovered");
        }

        hoveredBranch = null;
    });

    window.addEventListener("keydown", function (event) {
        var key = event.key.toLowerCase();

        if (["w", "a", "s", "d", "c", "g", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) {
            event.preventDefault();
            keys[key] = true;

            if (key === "g" && !event.repeat) {
                if (carriedBranch) {
                    deliverBranchToFire();
                } else {
                    grabHoveredBranch();
                }
            }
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