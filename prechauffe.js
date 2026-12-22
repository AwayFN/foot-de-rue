// Le navigateur met environ une seconde a preparer chaque effet d'image, un par un, au premier lancement.
// Ici on les lui fait tous preparer en meme temps avant de demarrer le jeu : il les garde ensuite en memoire.
async function prechauffe(o) {
	try {
		// sur la surface du jeu, avec les memes options activees : sinon le navigateur ne reutilise pas ce qu'il a prepare
		const gl = document.getElementById('canvas').getContext('webgl2');
		if (gl) gl.getSupportedExtensions().forEach((e) => gl.getExtension(e));
		const par = gl && gl.getExtension('KHR_parallel_shader_compile');
		if (!par) return;
		const rep = await fetch("ombrages.json"); if (!rep.ok) return; const L = await rep.json();
		const texte = document.getElementById('preparation');
		if (texte) texte.style.display = 'block';
		const progs = L.liste.map((e) => {
			const p = gl.createProgram();
			for (const [type, i] of [[gl.VERTEX_SHADER, e.v], [gl.FRAGMENT_SHADER, e.f]]) {
				const s = gl.createShader(type);
				gl.shaderSource(s, L.textes[i].map((n) => L.lignes[n]).join("\n"));
				gl.compileShader(s);
				gl.attachShader(p, s);
			}
			if (e.tf) gl.transformFeedbackVaryings(p, e.tf[0], e.tf[1]);
			gl.linkProgram(p);
			return p;
		});
		const debut = performance.now();
		for (;;) {
			const n = progs.filter((p) => gl.getProgramParameter(p, par.COMPLETION_STATUS_KHR)).length;
			if (o && o.onProgress) o.onProgress(n, progs.length);
			if (n === progs.length || performance.now() - debut > 120000) break;
			await new Promise((r) => setTimeout(r, 150));
		}
		console.log('PREPARE ' + progs.length + ' effets en ' + Math.round(performance.now() - debut) + ' ms, rates ' + progs.filter((p) => !gl.getProgramParameter(p, gl.LINK_STATUS)).length);
		if (texte) texte.style.display = 'none';
	} catch (err) {
		console.log('PREPARE impossible : ' + err);
	}
}
