
  /* ================= Tonų atvaizdavimas ir ekspozicija (REN-01, REN-02) – C1 =================
     Trys režimai: „neutral“ – Khronos PBR Neutral (numatytasis: katalogo spalvos lieka beveik nepakitusios),
     „agx“ – AgX (kinematografinis), „aces“ – ACES Filmic. three.js r158 dar neturi Neutral ir AgX, todėl jie įrašomi į
     tonemapping_pars_fragment: Neutral – kaip CustomToneMapping, AgX – vietoje ReinhardToneMapping (Reinhard programoje
     nenaudojamas). Kadangi kiekvienas režimas turi atskirą renderer.toneMapping reikšmę, three.js pats perkompiliuoja
     šešėliuokles, o kelio sekimo vaizdui keičiasi tik baigiamasis apdorojimas (FINAL_FS) – perrenderinti nereikia.
     Spalvų tekstūros – sRGB, normalių / šiurkštumo – tiesinės (a-pbr.js, a-scan.js), išvestis – sRGB. */
  const TM_GLSL = `
vec3 NamasNeutral( vec3 color ) {
	// Khronos PBR Neutral – formulė pagal Khronos aprašą (kaip three.js r162 realizacijoje, MIT)
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 namasAgxContrast( vec3 x ) {
	vec3 x2 = x * x; vec3 x4 = x2 * x2;
	return 15.5 * x4 * x2 - 40.14 * x4 * x + 31.96 * x4 - 6.868 * x2 * x + 0.4298 * x2 + 0.1191 * x - 0.00232;
}
vec3 NamasAgX( vec3 color ) {
	// AgX (Troy Sobotka; minimali realizacija kaip three.js r160)
	const mat3 S2R = mat3( vec3( 0.6274, 0.0691, 0.0164 ), vec3( 0.3293, 0.9195, 0.0880 ), vec3( 0.0433, 0.0113, 0.8956 ) );
	const mat3 R2S = mat3( vec3( 1.6605, - 0.1246, - 0.0182 ), vec3( - 0.5876, 1.1329, - 0.1006 ), vec3( - 0.0728, - 0.0083, 1.1187 ) );
	const mat3 Inset = mat3( vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ), vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ), vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 ) );
	const mat3 Outset = mat3( vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ), vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ), vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 ) );
	const float MinEv = - 12.47393, MaxEv = 4.026069;
	color *= toneMappingExposure;
	color = Inset * ( S2R * color );
	color = clamp( ( log2( max( color, 1e-10 ) ) - MinEv ) / ( MaxEv - MinEv ), 0.0, 1.0 );
	color = Outset * namasAgxContrast( color );
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	return clamp( R2S * color, 0.0, 1.0 );
}
`;
  (function patchToneMapping() {
    const S = T.ShaderChunk;
    let c = S && S.tonemapping_pars_fragment;
    if (!c || c.includes('NamasNeutral')) return;
    const r0 = c;
    c = c.replace(/vec3 ReinhardToneMapping\( vec3 color \) \{[\s\S]*?\n\}/, 'vec3 ReinhardToneMapping( vec3 color ) { return NamasAgX( color ); }');
    c = c.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', 'vec3 CustomToneMapping( vec3 color ) { return NamasNeutral( color ); }');
    if (c === r0 || !c.includes('return NamasAgX') || !c.includes('return NamasNeutral')) { console.warn('Tonų atvaizdavimo šešėliuoklė nepakeista'); return; }
    S.tonemapping_pars_fragment = c.replace('vec3 ReinhardToneMapping( vec3 color ) { return NamasAgX', TM_GLSL + '\nvec3 ReinhardToneMapping( vec3 color ) { return NamasAgX');
  })();
  const TONE_MODES = { neutral: T.CustomToneMapping, agx: T.ReinhardToneMapping, aces: T.ACESFilmicToneMapping };
  // pagrindinė ekspozicija pagal režimą: scenos šviesos suderintos su ACES (jis ~0,6 karto „šviesina“), Neutral ir AgX –
  // kad bendras šviesumas būtų panašus. Vartotojo EV pridedamas prie šios.
  const TONE_BASE = { neutral: 1.3, agx: 1.25, aces: 1.0 }; // AgX 1,6 → 1,25: su 1,6 vaizdas buvo išblukęs (C1b)
  N.TONE_MODES = Object.keys(TONE_MODES);
  function toneModeOf(name) { return TONE_MODES[name] != null ? TONE_MODES[name] : TONE_MODES.neutral; }
  function toneBase(name) { return TONE_BASE[name] || 1; }
