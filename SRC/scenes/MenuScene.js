// ============================================================
//  MenuScene.js
//  Menú principal. Inicia WorldScene en el nivel 0.
// ============================================================

export class MenuScene extends Phaser.Scene {
    constructor() {
        super("MenuScene");
    }

    create() {
        const { width, height } = this.scale;

        // ---------- Fondo ----------
        this.add.rectangle(width / 2, height / 2, width, height, 0x182238);

        // ---------- Título ----------
        this.add.text(width / 2, height * 0.18, "ANDY-GAME", {
            fontFamily: "Arial",
            fontSize: "30px",
            color: "#f4f0dc",
            fontStyle: "bold",
            resolution: window.devicePixelRatio || 2
        }).setOrigin(0.5);

        // ---------- Subtítulo ----------
        this.add.text(width / 2, height * 0.28, "El juego esta en pausa", {
            fontSize: "18px",
            color: "#d4dae7",
            resolution: window.devicePixelRatio || 2
        }).setOrigin(0.5);

        // ---------- Botón INICIAR ----------
        const startButton = this.add.text(width / 2, height / 2, "INICIAR", {
            fontSize: "30px",
            color: "#b9c8e8",
            backgroundColor: "#315b91",
            padding: { x: 15, y: 9 },
            resolution: window.devicePixelRatio || 2
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        startButton.on("pointerover", () => startButton.setStyle({ backgroundColor: "#3b76bf" }));
        startButton.on("pointerout",  () => startButton.setStyle({ backgroundColor: "#315b91" }));

        // ⬇️ Pasa levelIndex: 0 al arrancar el juego
        startButton.on("pointerdown", () => {
            this.scene.start("WorldScene", { levelIndex: 0 });
        });

        // ---------- Texto de ayuda ----------
        this.add.text(width / 2, 410, "Pulsar ENTER", {
            fontSize: "15px",
            color: "#ffffff",
            resolution: window.devicePixelRatio || 2
        }).setOrigin(0.5);

        // ⬇️ Enter también empieza en el nivel 0
        this.input.keyboard.once("keydown-ENTER", () => {
            this.scene.start("WorldScene", { levelIndex: 0 });
        });
    }
}