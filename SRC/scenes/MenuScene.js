export class MenuScene extends Phaser.Scene {
    constructor() {
        super("MenuScene");
    }

    create() {
        const { width, height } = this.scale;

        this.add.rectangle(width / 2, height / 2, width, height, 0x182238);

        this.add.text(width / 2, height * 0.18, "ANDY-GAME", {
            fontFamily: "Arial",
            fontSize: "30px",
            color: "#f4f0dc",
            fontStyle: "bold",
            resolution: window.devicePixelRatio || 2
        }).setOrigin(0.5);

        this.add.text(width / 2, height * 0.28, "El juego esta en pausa", {
            fontSize: "18px",
            color: "#d4dae7",
            resolution: window.devicePixelRatio || 2
        }).setOrigin(0.5);

        const startButton = this.add.text(width / 2, height / 2, "INICIAR", {
            fontSize: "30px",
            color: "#b9c8e8",
            backgroundColor: "#315b91",
            padding: { x: 15, y: 9 },
            resolution: window.devicePixelRatio || 2
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        startButton.on("pointerover", () => startButton.setStyle({ backgroundColor: "#3b76bf" }));
        startButton.on("pointerout",  () => startButton.setStyle({ backgroundColor: "#315b91" }));

        startButton.on("pointerdown", () => {
            this.scene.start("WorldScene", { levelIndex: 0 });
        });

        this.add.text(width / 2, 410, "Pulsar ENTER", {
            fontSize: "15px",
            color: "#ffffff",
            resolution: window.devicePixelRatio || 2
        }).setOrigin(0.5);

		this.input.keyboard.once("keydown-ENTER", () => {
            this.scene.start("WorldScene", { levelIndex: 0 });
        });
    }
}