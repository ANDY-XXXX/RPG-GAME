import { TILE, GAME_HEIGHT, GRAVITY, BODY_H, BODY_W } from "../config/constants.js";
import { LEVELS } from "../data/levels.js";   // ⬅️ Todos los niveles

// ---------- Constantes de gameplay ----------
const SPEED        = 220;                                  // velocidad de caminar
const JUMP_SPEED   = Math.sqrt(2 * GRAVITY * 2.5 * TILE);  // salto de 2.5 bloques
const DUCK_MULT    = 0.5;                                  // agachado = 50% velocidad
const HIT_COOLDOWN = 300;                                  // tiempo entre golpes al bloque ?
const RESPAWN_TIME = 4000;                                 // tiempo para reaparecer enemigos
const INVULN_TIME  = 1000;                                 // tiempo de invulnerabilidad
const STUN_TIME    = 250;                                  // tiempo sin control tras golpe


export class WorldScene extends Phaser.Scene {
    constructor() {
        super("WorldScene");
    }

    //  2. CICLO DE VIDA

    init(data) {
        if (data?.levelIndex !== undefined) {
            this.levelIndex = data.levelIndex;
        } else if (this.levelIndex === undefined) {
            this.levelIndex = 0;
        }
    }

    get currentLevel() {
        return LEVELS[this.levelIndex];
    }

    create() {
        // Dimensiones del mundo  
        const columns   = Math.max(...this.currentLevel.map(line => line.length));
        this.worldWidth = columns * TILE;

		// Datos del Player
        this.invulnerable   = false;
        this.stunned        = false;
        this.isDucking      = false;
        this.duckBob        = 0;
        this.maxHealth      = 6;              // 3 corazones × 2 medios
        this.health         = this.maxHealth;
        this.coinsCollected = 0;

        // Estado del nivel 
        this.hasKey     = false;
        this.doorOpened = false;
        this.doorParts  = [];

        this.createBackground();
        this.createGroups();
        this.buildLevel();
        this.spawnAllEnemies();
        this.createPlayer();
        this.setupCollisions();
        this.setupCamera();
        this.createHud();

        // Intradas 
        this.cursors = this.input.keyboard.createCursorKeys();

        // Debug 
        this.debugText = this.add.text(8, 8, "", { fontSize: "14px", color: "#ffffff" })
            .setScrollFactor(0)
            .setDepth(100);
    }

    //  3. CONSTRUCCIÓN DEL MUNDO

    createBackground() {
        const { width, height } = this.scale;

        // Color de base fijo a la pantalla
        this.add.rectangle(0, 0, width, height, 0xffb3c1).setOrigin(0).setScrollFactor(0);

        // Capas de parallax: [y, textura, factor de velocidad]
        this.layers = [
            this.addLayer(0,           "cloud",       0.1),
            this.addLayer(height / 2,  "cloud-solid", 0.2),
            this.addLayer(height / 2,  "trees",       0.3)
        ];
    }

    addLayer(y, key, factor) {
        const { width } = this.scale;
        const imageHeight = this.textures.get(key).getSourceImage().height;

        const layer = this.add.tileSprite(0, y, width, imageHeight, key)
            .setOrigin(0)
            .setScrollFactor(0);   // fija a la cámara; el scroll lo hacemos a mano
        layer.parallax = factor;
        return layer;
    }

    createGroups() {
        // Un grupo por tipo de objeto → cada tipo tiene su propia regla de colisión
        this.solids     = this.physics.add.staticGroup();  // bloquean al jugador
        this.hazards    = this.physics.add.staticGroup();  // hacen daño (spikes, lava)
        this.enemies    = this.physics.add.group();        // snails, bees
        this.coins      = this.physics.add.group({ allowGravity: false });
        this.breakables = this.physics.add.staticGroup();  // bloques ?
        this.doors      = this.physics.add.staticGroup();  // puerta (2 mitades)
        this.items      = this.physics.add.group({ allowGravity: false }); // llave

        // Datos sin sprite asociado
        this.enemySpawns = [];
        this.lavaTiles   = [];
    }

    buildLevel() {
        this.currentLevel.forEach((line, row) => {
            line.split("").forEach((symbol, col) => {
                switch (symbol) {
                    case "#": this.addTerrain(row, col);                break;
                    case "^": this.addSpikes(row, col);                 break;
                    case "1": this.addLava(row, col);                   break;
                    case "o": this.addCoin(row, col);                   break;
                    case "b": this.addBlueBlock(row, col);              break;
                    case "?": this.addBreakableBlock(row, col);         break;
                    case "d": this.addDoorPart(row, col, true);         break;
                    case "D": this.addDoorPart(row, col, false);        break;
                    case "S": this.addEnemySpawn('snail', row, col);    break;
                    case "B": this.addEnemySpawn('bee',   row, col);    break;
                    case "P":
                        this.spawn = {
                            x: col * TILE + TILE / 2,
                            y: row * TILE + TILE / 2
                        };
                        break;
                }
            });
        });
    }

    // CONSTRUCCIÓN DE TILES Y OBJETOS
    // ---------- Terreno ----------
    addTerrain(row, col) {
        const level = this.currentLevel;
        const isSolid = (r, c) => level[r] !== undefined && level[r][c] === "#";

        // Mira a los vecinos para elegir la variante visual correcta
        const isTop   = !isSolid(row - 1, col);
        const isLeft  = !isSolid(row, col - 1);
        const isRight = !isSolid(row, col + 1);

        const key = this.getGrassKey(isTop, isLeft, isRight);
        this.solids.create(col * TILE, row * TILE, key)
            .setOrigin(0)
            .refreshBody();
    }

    getGrassKey(isTop, isLeft, isRight) {
        if (isTop) {
            if (isLeft)  return "grass-start";
            if (isRight) return "grass-end";
            return "grass-middle";
        }
        if (isLeft)  return "grass-bottom-left";
        if (isRight) return "grass-bottom-right";
        return "grass-bottom";
    }

    // ---------- Obstáculos ----------
    addSpikes(row, col) {
        const spikes = this.hazards.create(col * TILE, row * TILE, "spikes").setOrigin(0);
        spikes.refreshBody();
        // La caja cubre solo la mitad de abajo de la celda
        spikes.body.setSize(TILE, TILE / 2);
        spikes.body.setOffset(0, TILE / 2);
    }

    addLava(row, col) {
        const lava = this.hazards.create(col * TILE, row * TILE, "lava-top").setOrigin(0);
        lava.refreshBody();
    }

    // ---------- Bloques ----------
    addBlueBlock(row, col) {
        // Sólido decorativo → al grupo solids
        this.solids.create(col * TILE, row * TILE, "block-blue")
            .setOrigin(0)
            .refreshBody();
    }

    addBreakableBlock(row, col) {
        const block = this.breakables.create(col * TILE, row * TILE, "block-exclamation")
            .setOrigin(0)
            .refreshBody();
        block.isBroken    = false;
        block.hitCount    = 0;   // 0 = intacto, 1 = activo, 2 = roto
        block.lastHitTime = 0;   // timestamp del último golpe (cooldown)
    }

    // ---------- Puerta ----------
    addDoorPart(row, col, isTop) {
        const key = isTop ? "door-closed-top" : "door-closed";
        const door = this.doors.create(col * TILE, row * TILE, key)
            .setOrigin(0)
            .refreshBody();
        door.isTop = isTop;
        this.doorParts.push(door);
    }

    //  5. JUGADOR
    createPlayer() {
        this.player = this.physics.add.sprite(this.spawn.x, this.spawn.y, 'player-purple');
        this.player.body.setCollideWorldBounds(true);

        // Hitbox: 60% ancho, 110% alto → alineada abajo (pies)
        this.player.body.setSize(BODY_W, BODY_H);
        this.player.body.setOffset(
            (this.player.width  - BODY_W) / 2,   // centrar horizontal
            this.player.height - BODY_H          // pegar abajo
        );

        // Límites del mundo: sin suelo abajo → puede caer al foso
        this.physics.world.setBounds(0, 0, this.worldWidth, GAME_HEIGHT);
        this.physics.world.setBoundsCollision(true, true, true, false);
    }

	//	Sigue al player
    setupCamera() {
        this.cameras.main.setBounds(0, 0, this.worldWidth, GAME_HEIGHT);
        this.cameras.main.startFollow(this.player, true, 0.1, 0.1);
    }

    setDucking(ducking) {
        this.isDucking = ducking;
        const body = this.player.body;

        const w      = TILE * 0.6;
        const standH = TILE * 1.1;
        const duckH  = TILE;

        if (ducking) {
            body.setSize(w, duckH);
            body.setOffset((this.player.width - w) / 2, this.player.height - duckH);
        } else {
            body.setSize(w, standH);
            body.setOffset((this.player.width - w) / 2, this.player.height - standH);
        }
    }

    //  6. COLISIONES 

    setupCollisions() {
        // ----- Jugador vs mundo -----
        this.physics.add.collider(this.player, this.solids);
        this.physics.add.overlap (this.player, this.hazards,    () => this.hurtPlayer());
        this.physics.add.overlap (this.player, this.coins,      this.onPlayerCoinOverlap,     null, this);
        this.physics.add.collider(this.player, this.breakables, this.onPlayerBreakableCollide, null, this);
        this.physics.add.overlap (this.player, this.items,      this.onPlayerItemOverlap,     null, this);
        this.physics.add.collider(this.player, this.doors,      this.onPlayerDoorCollide,     null, this);

        // ----- Enemigos vs mundo -----
        this.physics.add.collider(this.enemies, this.solids, this.onEnemySolidCollide, null, this);
        this.physics.add.collider(this.enemies, this.enemies, this.onEnemyEnemyCollide, null, this);

        // ----- Jugador vs enemigos (stomp o daño) -----
        this.physics.add.overlap(this.player, this.enemies, this.onPlayerEnemyOverlap, null, this);
    }

    // ============================================================
    //  7. ENEMIGOS
    // ============================================================

    // ---------- Spawn ----------
    addEnemySpawn(type, row, col) {
        this.enemySpawns.push({
            type,
            x: col * TILE + TILE / 2,
            y: row * TILE + TILE / 2
        });
    }

    spawnAllEnemies() {
        this.enemySpawns.forEach(data => this.spawnEnemy(data));
    }

    spawnEnemy(data) {
        const key = data.type === 'snail' ? 'snail-walk-a' : 'bee-a';
        const enemy = this.enemies.create(data.x, data.y, key);

        // Metadatos
        enemy.enemyType = data.type;
        enemy.spawnX    = data.x;
        enemy.spawnY    = data.y;
        enemy.isDead    = false;

        // Hitbox un poco menor que la celda
        enemy.body.setSize(enemy.width * 0.8, enemy.height * 0.8);
        enemy.body.setOffset(enemy.width * 0.1, enemy.height * 0.1);
        enemy.body.setCollideWorldBounds(true);

        if (data.type === 'snail') {
            enemy.body.setAllowGravity(true);
            enemy.setVelocityX(-60);
            enemy.setFlipX(false);
            enemy.anims.play('snail-walk', true);
        } else {
            // Bee: vuela (sin gravedad) y patrulla horizontal
            enemy.body.setAllowGravity(false);
            enemy.anims.play('bee-fly', true);
            this.startBeePatrol(enemy);
        }
    }

    // ---------- IA ----------
    startBeePatrol(enemy) {
        // Reset de estado
        enemy.x = enemy.spawnX;
        enemy.y = enemy.spawnY;
        enemy.setFlipX(true);   // SVG mira a la izquierda por defecto

        if (enemy.patrolTween) enemy.patrolTween.stop();
        if (enemy.bobTween)    enemy.bobTween.stop();

        const range    = 100;   // píxeles a cada lado
        const duration = 2000;  // duración de cada tramo

        // Patrulla horizontal ida y vuelta
        enemy.patrolTween = this.tweens.add({
            targets: enemy,
            x: enemy.spawnX + range,
            duration,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.InOut',
            onYoyo:   () => enemy.setFlipX(false),  // llegó a la derecha → mira izquierda
            onRepeat: () => enemy.setFlipX(true)    // volvió al spawn → mira derecha
        });

        // Bob vertical (se superpone → trayectoria ondulada)
        enemy.bobTween = this.tweens.add({
            targets: enemy,
            y: enemy.spawnY - 10,
            duration: 900,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.InOut'
        });
    }

    // ---------- Callbacks de colisión ----------
    onEnemySolidCollide(enemy, _solid) {
        if (enemy.enemyType !== 'snail' || enemy.isDead) return;

        // Rebote contra paredes (izq/der), no contra suelo
        if (enemy.body.blocked.left)       enemy.setVelocityX(60);
        else if (enemy.body.blocked.right) enemy.setVelocityX(-60);

        // Invertido: si va a la derecha → flip activo
        enemy.setFlipX(enemy.body.velocity.x > 0);
    }

    onEnemyEnemyCollide(a, b) {
        if (a.isDead || b.isDead) return;
        if (a.enemyType === 'snail') a.setVelocityX(a.body.velocity.x * -1);
        if (b.enemyType === 'snail') b.setVelocityX(b.body.velocity.x * -1);
        a.setFlipX(a.body.velocity.x < 0);
        b.setFlipX(b.body.velocity.x < 0);
    }

    onPlayerEnemyOverlap(player, enemy) {
        if (enemy.isDead) return;

        // Stomp = cae Y sus pies están por encima del centro del enemigo
        const isFalling = player.body.velocity.y > 0;
        const fromAbove = player.body.bottom < enemy.body.center.y;

        if (isFalling && fromAbove) {
            this.stompEnemy(enemy);
            player.body.setVelocityY(-350);   // rebote
        } else {
            this.hurtPlayer();
        }
    }

    // ---------- Muerte y respawn ----------
    stompEnemy(enemy) {
        if (enemy.isDead) return;
        enemy.isDead = true;
        enemy.body.enable = false;
        enemy.setVelocity(0, 0);

        // Parar tweens de movimiento
        if (enemy.patrolTween) enemy.patrolTween.stop();
        if (enemy.bobTween)    enemy.bobTween.stop();

        if (enemy.enemyType === 'snail') {
            // ---- Snail: se mete en su caparazón ----
            enemy.anims.stop();
            enemy.setTexture('snail-shell');

            this.tweens.add({
                targets: enemy,
                scaleY: 0.7, scaleX: 1.1,
                duration: 100, yoyo: true,
                onComplete: () => {
                    this.time.delayedCall(500, () => {
                        this.tweens.add({
                            targets: enemy,
                            alpha: 0,
                            duration: 400,
                            onComplete: () => enemy.setVisible(false)
                        });
                    });
                }
            });
        } else {
            // ---- Bee: aplastada y fade ----
            this.tweens.add({
                targets: enemy,
                scaleY: 0.3, scaleX: 1.3, alpha: 0,
                duration: 300,
                onComplete: () => enemy.setVisible(false)
            });
        }

        this.time.delayedCall(RESPAWN_TIME, () => this.respawnEnemy(enemy));
    }

    respawnEnemy(enemy) {
        // Reset visual y físico
        enemy.isDead      = false;
        enemy.body.enable = true;
        enemy.setPosition(enemy.spawnX, enemy.spawnY);
        enemy.body.reset(enemy.spawnX, enemy.spawnY);
        enemy.setScale(1);
        enemy.setAlpha(1);
        enemy.setVisible(true);

        if (enemy.enemyType === 'snail') {
            enemy.setVelocity(-60, 0);
            enemy.setFlipX(false);
            enemy.anims.play('snail-walk', true);
        } else {
            enemy.setVelocity(0, 0);
            enemy.anims.play('bee-fly', true);
            this.startBeePatrol(enemy);
        }
    }

    // ============================================================
    //  8. MONEDAS
    // ============================================================

    addCoin(row, col) {
        const coin = this.coins.create(col * TILE + TILE / 2, row * TILE + TILE / 2, 'coin-gold');
        coin.setDepth(5);
        coin.anims.play('coin-spin', true);

        // Bob suave (guardamos referencia para parar el tween al recoger)
        coin.bobTween = this.tweens.add({
            targets: coin,
            y: coin.y - 5,
            duration: 700,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.InOut'
        });
    }

    onPlayerCoinOverlap(player, coin) {
        if (coin.collected) return;
        coin.collected = true;
        coin.body.enable = false;
        coin.anims.stop();
        if (coin.bobTween) coin.bobTween.stop();

        this.coinsCollected += 1;
        this.updateCoinHud();

        // Recogida: sube, se agranda y se desvanece
        this.tweens.add({
            targets: coin,
            y: coin.y - 24,
            alpha: 0,
            scale: 1.3,
            duration: 280,
            ease: 'Quad.Out',
            onComplete: () => coin.destroy()
        });
    }

    // ============================================================
    //  9. BLOQUE ROMPIBLE + LLAVE + PUERTA
    // ============================================================

    // ---------- Bloque rompible (2 etapas) ----------
    onPlayerBreakableCollide(player, block) {
        if (block.isBroken) return;

        // Solo cuenta como golpe si toca por arriba o por abajo
        if (!player.body.touching.up && !player.body.touching.down) return;

        // Cooldown: evita que un mismo contacto cuente como varios golpes
        if (this.time.now - block.lastHitTime < HIT_COOLDOWN) return;
        block.lastHitTime = this.time.now;

        block.hitCount++;

        if (block.hitCount === 1) {
            // ---- PRIMER GOLPE: activar el bloque ----
            block.setTexture('block-exclamation-active');

            this.tweens.add({
                targets: block,
                scaleX: 1.1, scaleY: 0.85,
                duration: 100, yoyo: true,
                ease: 'Quad.Out'
            });

            // Rebote al jugador para que se sienta el impacto
            if (player.body.touching.up) player.body.setVelocityY(120);
        } else {
            // ---- SEGUNDO GOLPE: romper y soltar llave ----
            this.breakBlock(block);
        }
    }

    breakBlock(block) {
        block.isBroken    = true;
        block.body.enable = false;

        this.tweens.add({
            targets: block,
            alpha: 0, scaleX: 1.3, scaleY: 0.3,
            duration: 250,
            ease: 'Quad.Out',
            onComplete: () => block.setVisible(false)
        });

        // La llave sale del CENTRO del bloque
        this.spawnKey(block.x + TILE / 2, block.y + TILE / 2);
    }

    // ---------- Llave ----------
    spawnKey(x, y) {
        const key = this.items.create(x, y, 'key').setDepth(5);

        // Gravedad solo para esta llave (el grupo tiene allowGravity: false)
        key.body.setAllowGravity(true);
        key.body.setVelocity(0, -250);   // pequeño "pop" hacia arriba
        key.hasLanded = false;

        // Al tocar el suelo: detenerse y empezar a bobear
        this.physics.add.collider(key, this.solids, () => {
            if (key.hasLanded) return;
            if (!key.body.touching.down && !key.body.blocked.down) return;

            key.hasLanded = true;
            key.body.setAllowGravity(false);
            key.body.setVelocity(0, 0);

            this.tweens.add({
                targets: key,
                y: key.y - 6,
                duration: 800,
                yoyo: true,
                repeat: -1,
                ease: 'Sine.InOut'
            });
        });

        // Red de seguridad: si cae al foso, destruirla tras 8s
        this.time.delayedCall(8000, () => {
            if (!key.hasLanded && key.active) key.destroy();
        });
    }

    onPlayerItemOverlap(player, item) {
        if (item.texture.key !== 'key') return;
        if (this.hasKey) return;

        this.hasKey = true;
        this.updateKeyHud();

        this.tweens.add({
            targets: item,
            y: item.y - 24,
            alpha: 0,
            scale: 1.4,
            duration: 280,
            onComplete: () => item.destroy()
        });
    }

    // ---------- Puerta ----------
    onPlayerDoorCollide(player, door) {
        if (this.doorOpened) return;
        if (!this.hasKey) return;   // sin llave: colisión normal, bloquea

        this.openDoor();
    }

    openDoor() {
        this.doorOpened = true;
        this.hasKey     = false;
        this.updateKeyHud();

        // Cambia las dos mitades a "open" y desactiva el body
        this.doorParts.forEach(part => {
            part.setTexture(part.isTop ? 'door-open-top' : 'door-open');
            part.body.enable = false;
        });

        this.cameras.main.flash(300, 255, 255, 255);
        this.time.delayedCall(600, () => this.showLevelComplete());
    }

    // ⬇️ AHORA lanza la escena de resumen, no muestra texto local
    showLevelComplete() {
        this.scene.start("LevelCompleteScene", {
            levelIndex:  this.levelIndex,
            coins:       this.coinsCollected,
            health:      this.health,
            isLastLevel: this.levelIndex >= LEVELS.length - 1
        });
    }

    // ============================================================
    //  10. HUD
    // ============================================================

    createHud() {
        const depth  = 100;
        const margin = 24;

        // ---------- Monedas (arriba-izquierda) ----------
        const coinY = margin;
        const coinX = margin;

        this.add.image(coinX, coinY, 'hud-coin')
            .setOrigin(0, 0.5).setScrollFactor(0).setDepth(depth);

        const iconW = 32;
        this.add.image(coinX + iconW + 4, coinY, 'hud-character-multiply')
            .setOrigin(0, 0.5).setScrollFactor(0).setDepth(depth);

        const multiplyW    = 24;
        const digitsStartX = coinX + iconW + 4 + multiplyW + 6;
        const digitGap     = 18;

        this.coinDigits = [];
        for (let i = 0; i < 3; i++) {
            const d = this.add.image(digitsStartX + i * digitGap, coinY, 'hud-character-0')
                .setOrigin(0, 0.5).setScrollFactor(0).setDepth(depth).setVisible(false);
            this.coinDigits.push(d);
        }
        this.updateCoinHud();

        // ---------- Corazones (arriba-derecha) ----------
        const numHearts  = this.maxHealth / 2;
        const heartGap   = 32;
        const heartHalfW = 16;
        const heartY     = margin;

        const rightmostCenterX = this.scale.width - margin - heartHalfW;
        const startX           = rightmostCenterX - (numHearts - 1) * heartGap;

        this.heartSprites = [];
        for (let i = 0; i < numHearts; i++) {
            const h = this.add.image(startX + i * heartGap, heartY, 'hud-heart')
                .setScrollFactor(0).setDepth(depth);
            this.heartSprites.push(h);
        }
        this.updateHeartsHud();

        // ---------- Llave (debajo de las monedas) ----------
        this.keyHudIcon = this.add.image(margin + 16, margin + 46, 'hud-key')
            .setScrollFactor(0).setDepth(depth).setVisible(false);
    }

    updateCoinHud() {
        const str   = String(this.coinsCollected);
        const start = this.coinDigits.length - str.length;

        this.coinDigits.forEach((d, i) => {
            if (i < start) {
                d.setVisible(false);
            } else {
                d.setVisible(true).setTexture(`hud-character-${str[i - start]}`);
            }
        });
    }

    updateKeyHud() {
        this.keyHudIcon.setVisible(this.hasKey);
    }

    updateHeartsHud() {
        this.heartSprites.forEach((h, i) => {
            const val = this.health - (i * 2);
            if (val >= 2)       h.setTexture('hud-heart');
            else if (val === 1) h.setTexture('hud-heart-half');
            else                h.setTexture('hud-heart-empty');
        });
    }

    // ============================================================
    //  11. DAÑO Y MUERTE DEL JUGADOR
    // ============================================================

    hurtPlayer() {
        if (this.invulnerable) return;
        if (this.isDucking) this.setDucking(false);

        // --- Vida ---
        this.health -= 1;
        this.updateHeartsHud();
        this.animateHeartDamage();

        if (this.health <= 0) {
            this.playerDie();
            return;
        }

        // --- Feedback ---
        this.invulnerable = true;
        this.stunned      = true;

        this.player.anims.play('player-hit', true);
        this.player.body.setVelocity(-200, -350);
        this.player.setAlpha(0.4);

        this.time.delayedCall(STUN_TIME, () => { this.stunned = false; });
        this.time.delayedCall(INVULN_TIME, () => {
            this.invulnerable = false;
            this.player.setAlpha(1);
        });
    }

    playerDie() {
        this.player.body.setEnable(false);
        this.player.anims.stop();
        this.player.setTint(0xff5555);

        // Reinicia el MISMO nivel (conservando levelIndex)
        this.time.delayedCall(900, () => {
            this.scene.restart({ levelIndex: this.levelIndex });
        });
    }

    // ============================================================
    //  12. UPDATE (input + física + animación)
    // ============================================================

    update() {
        // ---------- Parallax ----------
        this.layers.forEach(layer => {
            layer.tilePositionX = this.cameras.main.scrollX * layer.parallax;
        });

        const body     = this.player.body;
        const onGround = body.blocked.down;

        // ---------- 1. Agacharse ----------
        const wantsDuck = this.cursors.down.isDown && onGround && !this.stunned;
        if (wantsDuck && !this.isDucking)       this.setDucking(true);
        else if (!wantsDuck && this.isDucking)  this.setDucking(false);

        // ---------- 2. Movimiento horizontal ----------
        if (!this.stunned) {
            const speed = this.isDucking ? SPEED * DUCK_MULT : SPEED;

            if (this.cursors.left.isDown) {
                body.setVelocityX(-speed);
                this.player.setFlipX(true);
            } else if (this.cursors.right.isDown) {
                body.setVelocityX(speed);
                this.player.setFlipX(false);
            } else {
                body.setVelocityX(0);
            }
        }

        // ---------- 3. Salto ----------
        if (this.cursors.up.isDown && onGround && !this.isDucking) {
            body.setVelocityY(-JUMP_SPEED);
        }

        // ---------- 4. Animación según estado ----------
        this.updateAnimation(onGround);

        // ---------- 5. Caída al vacío: reinicia el mismo nivel ----------
        if (this.player.y > GAME_HEIGHT + TILE) {
            this.scene.restart({ levelIndex: this.levelIndex });
        }

        // ---------- 6. Bob al caminar agachado ----------
        if (this.isDucking && Math.abs(body.velocity.x) > 10) {
            this.duckBob += 0.35;
            this.player.setAngle(Math.sin(this.duckBob) * 3);
        } else if (this.player.angle !== 0) {
            this.player.setAngle(0);
            this.duckBob = 0;
        }

        // ---------- 7. Debug ----------
        this.debugText.setText(
            `nivel: ${this.levelIndex + 1}  ` +
            `gravedad: ${this.physics.world.gravity.y}  ` +
            `vy: ${Math.round(body.velocity.y)}  ` +
            `suelo: ${onGround}  duck: ${this.isDucking}`
        );
    }

    updateAnimation(onGround) {
        if (this.stunned) return;   // la anim de hit se respeta

        if (this.isDucking) {
            this.player.anims.play('player-duck', true);
        } else if (!onGround) {
            this.player.anims.play('player-jump', true);
        } else if (Math.abs(this.player.body.velocity.x) > 10) {
            this.player.anims.play('player-walk', true);
        } else {
            this.player.anims.play('player-idle', true);
        }
    }

    // ============================================================
    //  13. HELPERS DE ANIMACIÓN
    // ============================================================

    animateHeartDamage() {
        // El corazón que cambia de estado es floor(health / 2):
        //   health=5 → 2 (lleno→medio)     health=4 → 2 (medio→vacío)
        //   health=3 → 1                   health=2 → 1
        //   health=1 → 0                   health=0 → 0 (muere)
        const idx = Phaser.Math.Clamp(
            Math.floor(this.health / 2),
            0,
            this.heartSprites.length - 1
        );
        this.zigzagHeart(this.heartSprites[idx]);
    }

    zigzagHeart(heart) {
        const baseX = heart.x;
        const baseY = heart.y;

        // Zigzag bajando + rebote al volver
        this.tweens.chain({
            targets: heart,
            tweens: [
                { x: baseX + 3, y: baseY + 3,  duration: 70, ease: 'Sine.InOut' },
                { x: baseX - 3, y: baseY + 6,  duration: 70, ease: 'Sine.InOut' },
                { x: baseX + 3, y: baseY + 9,  duration: 70, ease: 'Sine.InOut' },
                { x: baseX - 2, y: baseY + 11, duration: 70, ease: 'Sine.InOut' },
                { x: baseX,     y: baseY,      duration: 160, ease: 'Back.Out' }
            ]
        });
    }
}