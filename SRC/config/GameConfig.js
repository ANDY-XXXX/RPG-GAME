export function CreateGameConfig(canvas){
	return {
		type: Phaser.AUTO,	/* Declaramos AUTO para asegurar que utilice WEBGL o CANVAS */
		parent: 'Game-Container', /* Donce cargara Phaser el canvas */
		
		// Dimenciones del Canvas
		with: 150,
		height:	600,

		// Auto escalado del CANVAS 
		scale: {
			mode: Phaser.Scale.FIT,
			autoCenter: Phaser.Scale.CENTER_BOTH
		},

		// Fisicas de movimiento y coliciones
		Physics: {
			default: 'arcade',
			arcade: {
				// Gravedad del objeto
				gravity : {
					y: 900
				},
				// Solo para ver su hitbox 
				debug: true
			}
		},
		// Las ecenas se cargaran del main.js
		scene: canvas
	}
}