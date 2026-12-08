import { TILE, GAME_HEIGHT, GRAVITY, BODY_H, BODY_W} from "../config/constants.js";
import { LEVEL_1 } from "../data/level1.js";

const SPEED = 220;
const JUMP_SPEED = Math.sqrt(2 * GRAVITY * 2.5 * TILE);   // salto de 2.5 bloques de alto

export class WorldScene extends Phaser.Scene {
    constructor() {
        super("WorldScene");
    }

    create() {
        const columns = Math.max(...LEVEL_1.map((line) => line.length));
        this.worldWidth = columns * TILE;
        this.invulnerable = false;
        this.stunned = false;
		this.isDucking    = false;
		this.duckBob = 0;

        this.createBackground();
        this.createGroups();
        this.buildLevel();
		// this.startLavaAnimation();
        this.createPlayer();
        this.setupCollisions();
        this.setupCamera();

        this.cursors = this.input.keyboard.createCursorKeys();

		this.debugText = this.add.text(8, 8, "", { fontSize: "14px", color: "#ffffff" })
		.setScrollFactor(0)
		.setDepth(100);
    }

    // ------------------------------------------------------------ fondo
    createBackground() {
		const { width, height } = this.scale;

		// Color de base, fijo a la pantalla
		this.add.rectangle(0, 0, width, height, 0xffb3c1).setOrigin(0).setScrollFactor(0);

		// Capas: [posición y, imagen, velocidad de parallax]
		this.layers = [
			this.addLayer(0, "cloud", 0.1),
			this.addLayer(height / 2, "cloud-solid", 0.2),
			this.addLayer(height / 2, "trees", 0.3)
		];
	}

	addLayer(y, key, factor) {
		const { width } = this.scale;
		const imageHeight = this.textures.get(key).getSourceImage().height;

		const layer = this.add.tileSprite(0, y, width, imageHeight, key)
			.setOrigin(0)
			.setScrollFactor(0);   // pegada a la cámara; el movimiento lo hacemos nosotros
		layer.parallax = factor;
		return layer;
	}

    // ------------------------------------------------------------ grupos
    createGroups() {
        // Un grupo por tipo de objeto: cada tipo tendrá su propia regla de colisión
        this.solids = this.physics.add.staticGroup();    // bloquean
        this.hazards = this.physics.add.staticGroup();   // hacen daño
		this.lavaTiles = [];
    }

    // ------------------------------------------------------------ nivel
    buildLevel() {
        LEVEL_1.forEach((line, row) => {
            line.split("").forEach((symbol, col) => {
                if (symbol === "#") this.addTerrain(row, col);
                if (symbol === "^") this.addSpikes(row, col);
				if (symbol === "1") this.addLava(row, col);
                if (symbol === "P") {
                    this.spawn = { x: col * TILE + TILE / 2, y: row * TILE + TILE / 2 };
                }
            });
        });
    }

    addTerrain(row, col) {
        // Mira a los vecinos para saber si es esquina, borde o centro
        // const isSolid = (r, c) => LEVEL_1[r]?.[c] === "#";

		function isSolid(r, c) {
			if (LEVEL_1[r] !== undefined && LEVEL_1[r][c] === "#") {
				return true;
			}
			return false;
		}

		
        const isTop = !isSolid(row - 1, col);
        const isLeft = !isSolid(row, col - 1);
        const isRight = !isSolid(row, col + 1);

        const key = this.getGrassKey(isTop, isLeft, isRight);
        this.solids.create(col * TILE, row * TILE, key).setOrigin(0).refreshBody();
    }

    getGrassKey(isTop, isLeft, isRight) {
        if (isTop) {
            if (isLeft) return "grass-start";
            if (isRight) return "grass-end";
            return "grass-middle";
        }
        if (isLeft) return "grass-bottom-left";
        if (isRight) return "grass-bottom-right";
        return "grass-bottom";
    }

    addSpikes(row, col) {
        const spikes = this.hazards.create(col * TILE, row * TILE, "spikes").setOrigin(0);
        spikes.refreshBody();
        // La caja solo cubre la mitad de abajo (setOffset mide desde la esquina de la imagen)
        spikes.body.setSize(TILE, TILE / 2);
        spikes.body.setOffset(0, TILE / 2);
    }

	addLava(row, col) {
		const lava = this.hazards.create(col * TILE, row * TILE, "lava-top").setOrigin(0);
		lava.refreshBody();
	}

	createPlayer() {
		// ANTES (roto): this.solid.create(x, y, w, h, key)  ❌
		// AHORA: un sprite físico normal
		this.player = this.physics.add.sprite(this.spawn.x, this.spawn.y, 'player-purple');
		this.player.body.setCollideWorldBounds(true);

		// Hitbox: 60% de ancho, 90% de alto, alineada abajo (pies)
		this.player.body.setSize(BODY_W, BODY_H);
		this.player.body.setOffset(
			(this.player.width  - BODY_W) / 2,   // centrar horizontal
			this.player.height - BODY_H          // pegar abajo
		);

		this.physics.world.setBounds(0, 0, this.worldWidth, GAME_HEIGHT);
		this.physics.world.setBoundsCollision(true, true, true, false);
	}

    setupCollisions() {
        this.physics.add.collider(this.player, this.solids);                            // bloquea
        this.physics.add.overlap(this.player, this.hazards, () => this.hurtPlayer());   // solo avisa
    }

    setupCamera() {
        this.cameras.main.setBounds(0, 0, this.worldWidth, GAME_HEIGHT);
        this.cameras.main.startFollow(this.player, true, 0.1, 0.1);
    }

    // ------------------------------------------------------------ reglas
    hurtPlayer() {
        if (this.invulnerable) return;       // evita que dañe en cada frame
        this.invulnerable = true;
        this.stunned = true;                 // un momento sin control para que se note el rebote

        this.player.body.setVelocity(-200, -350);
        this.player.setAlpha(0.4);

        this.time.delayedCall(250, () => { this.stunned = false; });
        this.time.delayedCall(1000, () => {
            this.invulnerable = false;
            this.player.setAlpha(1);
        });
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

	hurtPlayer() {
		if (this.invulnerable) return;

		if (this.isDucking) this.setDucking(false);   // te enderezas al recibir daño

		this.invulnerable = true;
		this.stunned      = true;

		this.player.anims.play('player-hit', true);   // ← frame de golpe
		this.player.body.setVelocity(-200, -350);
		this.player.setAlpha(0.4);

		this.time.delayedCall(250, () => { this.stunned = false; });
		this.time.delayedCall(1000, () => {
			this.invulnerable = false;
			this.player.setAlpha(1);
		});
	}

	update() {
		this.layers.forEach(layer => {
			layer.tilePositionX = this.cameras.main.scrollX * layer.parallax;
		});

		const body    = this.player.body;
		const onGround = body.blocked.down;

		// --- 1. Estado agachado ---
		const wantsDuck = this.cursors.down.isDown && onGround && !this.stunned;
		if (wantsDuck && !this.isDucking)       this.setDucking(true);
		else if (!wantsDuck && this.isDucking)  this.setDucking(false);

		// --- 2. Movimiento horizontal ---
		if (!this.stunned) {
			// Agachado = 50% de velocidad (se siente pesado, como debe ser)
			const speed = this.isDucking ? SPEED * 0.5 : SPEED;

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

		// --- 3. Salto ---
		if (this.cursors.up.isDown && onGround && !this.isDucking) {
			body.setVelocityY(-JUMP_SPEED);
		}

		// --- 4. Animación según estado ---
		this.updateAnimation(onGround);

		// --- 5. Caída al vacío ---
		if (this.player.y > GAME_HEIGHT + TILE) this.scene.restart();

		// --- 6. Bob para simular crouch-walk ---
		if (this.isDucking && Math.abs(body.velocity.x) > 10) {
			this.duckBob += 0.35;
			this.player.setAngle(Math.sin(this.duckBob) * 3);   // ±3°
		} else if (this.player.angle !== 0) {
			this.player.setAngle(0);
			this.duckBob = 0;
		}

		this.debugText.setText(
			`gravedad: ${this.physics.world.gravity.y}  vy: ${Math.round(body.velocity.y)}  suelo: ${onGround}  duck: ${this.isDucking}`
		);
	}

	updateAnimation(onGround) {
		if (this.stunned) return;                       // hit anim se respeta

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
}