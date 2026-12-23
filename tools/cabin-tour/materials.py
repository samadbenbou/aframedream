"""Procedural Cycles materials. No image textures, so nothing here needs a licence."""
import bpy


class Nodes:
    def __init__(self, tree):
        self.t = tree

    def __call__(self, kind, inputs=None, **props):
        n = self.t.nodes.new(kind)
        for k, v in props.items():
            setattr(n, k, v)
        for k, v in (inputs or {}).items():
            self.set(n.inputs[k], v)
        return n

    def set(self, socket, v):
        if isinstance(v, bpy.types.NodeSocket):
            self.t.links.new(v, socket)
        else:
            socket.default_value = v

    def ramp(self, fac, stops):
        n = self('ShaderNodeValToRGB', {'Fac': fac})
        e = n.color_ramp.elements
        while len(e) < len(stops):
            e.new(0.5)
        for el, (p, c) in zip(e, stops):
            el.position, el.color = p, rgb(c)
        return n.outputs['Color']

    def mix(self, fac, a, b, mode='MIX'):
        n = self('ShaderNodeMix', data_type='RGBA', blend_type=mode)
        self.set(n.inputs[0], fac), self.set(n.inputs[6], a), self.set(n.inputs[7], b)
        return n.outputs[2]

    def math(self, op, a, b=0.0):
        n = self('ShaderNodeMath', operation=op)
        self.set(n.inputs[0], a), self.set(n.inputs[1], b)
        return n.outputs[0]

    def noise(self, vec, scale, detail=4.0, rough=0.55, distortion=0.0):
        return self('ShaderNodeTexNoise', {'Vector': vec, 'Scale': scale, 'Detail': detail, 'Roughness': rough, 'Distortion': distortion}).outputs['Fac']

    def scaled(self, vec, s):
        return self('ShaderNodeMapping', {'Vector': vec, 'Scale': s}).outputs[0]

    def bump(self, height, strength=0.3, distance=0.01):
        return self('ShaderNodeBump', {'Height': height, 'Strength': strength, 'Distance': distance}).outputs[0]


def rgb(c):
    """'#rrggbb' (sRGB) or linear tuple → linear RGBA."""
    if isinstance(c, str):
        v = [int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)]
        return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in v) + (1.0,)
    return tuple(c) if len(c) == 4 else tuple(c) + (1.0,)


def new(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    m.node_tree.nodes.clear()
    n = Nodes(m.node_tree)
    out = n('ShaderNodeOutputMaterial')
    return m, n, out.inputs['Surface']


def principled(n, out, **inputs):
    p = n('ShaderNodeBsdfPrincipled', {k.replace('_', ' '): v for k, v in inputs.items()})
    n.set(out, p.outputs[0])
    return p


def wood(name, dark, light, rough=0.5, contrast=1.0, bump=0.12, coat=0.0, tone=0.35):
    """Long grain following each board, with fibres, growth bands and a different tone per board."""
    m, n, out = new(name)
    v = n('ShaderNodeAttribute', attribute_name='wood').outputs['Vector']
    rnd = n('ShaderNodeAttribute', attribute_name='tone').outputs['Fac']
    bands = n.noise(n.scaled(v, (0.55, 9, 9)), 1.0, 3, 0.5, 1.1)
    rings = n('ShaderNodeTexWave', {'Vector': n.scaled(v, (0.28, 7, 7)), 'Scale': 1.3, 'Distortion': 9.0, 'Detail': 3.0, 'Detail Scale': 0.9}, bands_direction='Y').outputs['Fac']
    fibre = n.noise(n.scaled(v, (5, 260, 260)), 1.0, 3, 0.7)
    grain = n.math('ADD', n.math('MULTIPLY', bands, 0.6), n.math('ADD', n.math('MULTIPLY', rings, 0.22), n.math('MULTIPLY', fibre, 0.3)))
    lo, hi = 0.55 - 0.3 / contrast, 0.55 + 0.25 / contrast
    col = n.ramp(grain, [(max(0, lo), dark), (min(1, hi), light)])
    shade = n.math('ADD', 1 - tone / 2, n.math('MULTIPLY', rnd, tone))
    grey = n('ShaderNodeCombineColor', {'Red': shade, 'Green': shade, 'Blue': shade}).outputs[0]
    principled(n, out, Base_Color=n.mix(1.0, col, grey, 'MULTIPLY'), Roughness=n.math('ADD', rough - 0.08, n.math('MULTIPLY', fibre, 0.2)),
               Normal=n.bump(grain, bump, 0.004), Coat_Weight=coat, Coat_Roughness=0.25)
    return m


def plain(name, color, rough=0.5, metal=0.0, bump=0.0, scale=60.0, vary=0.0, **extra):
    m, n, out = new(name)
    p = principled(n, out, Base_Color=rgb(color), Roughness=rough, Metallic=metal, **extra)
    if bump or vary:
        co = n('ShaderNodeNewGeometry').outputs['Position']
        h = n.noise(co, scale, 5)
        if bump:
            n.set(p.inputs['Normal'], n.bump(h, bump, 0.01))
        if vary:
            c = rgb(color)
            a, b = tuple(x * (1 - vary) for x in c[:3]), tuple(min(1, x * (1 + vary)) for x in c[:3])
            n.set(p.inputs['Base Color'], n.ramp(n.noise(co, scale / 25, 4), [(0.3, a), (0.7, b)]))
    return m


def fabric(name, color, dark=0.7, scale=420.0, sheen=0.3):
    m, n, out = new(name)
    co = n('ShaderNodeTexCoord').outputs['Object']
    c = rgb(color)
    weave = n.math('MULTIPLY', n.math('ADD', n.math('SINE', n('ShaderNodeSeparateXYZ', {0: n.scaled(co, (scale,) * 3)}).outputs[0]), 1),
                   n.math('ADD', n.math('SINE', n('ShaderNodeSeparateXYZ', {0: n.scaled(co, (scale,) * 3)}).outputs[1]), 1))
    fuzz = n.noise(co, 90, 4, 0.7)
    h = n.math('ADD', n.math('MULTIPLY', weave, 0.15), fuzz)
    principled(n, out, Base_Color=n.ramp(fuzz, [(0.3, tuple(x * dark for x in c[:3])), (0.7, c)]), Roughness=0.95,
               Sheen_Weight=sheen, Sheen_Roughness=0.5, Normal=n.bump(h, 0.35, 0.002))
    return m


def berber_rug(name):
    """Cream wool with a charcoal diamond lattice, in object space (metres)."""
    m, n, out = new(name)
    co = n('ShaderNodeTexCoord').outputs['Object']
    wob = n('ShaderNodeTexNoise', {'Vector': co, 'Scale': 5.0, 'Detail': 3.0}).outputs['Color']
    p = n('ShaderNodeVectorMath', {0: co, 1: n('ShaderNodeVectorMath', {0: wob, 'Scale': 0.05}, operation='SCALE').outputs[0]}, operation='ADD').outputs[0]
    s = n('ShaderNodeSeparateXYZ', {0: p}).outputs
    lines = []
    for op in ('ADD', 'SUBTRACT'):
        d = n.math(op, n.math('MULTIPLY', s[0], 1.7), s[1])
        lines.append(n.math('ABSOLUTE', n.math('SUBTRACT', n.math('FRACT', n.math('MULTIPLY', d, 1.35)), 0.5)))
    near = n.math('MINIMUM', lines[0], lines[1])
    fuzz = n.noise(co, 160, 4, 0.75)
    line = n.math('LESS_THAN', n.math('ADD', near, n.math('MULTIPLY', fuzz, 0.02)), 0.045)
    cream = n.ramp(fuzz, [(0.3, '#b9ab93'), (0.7, '#efe6d5')])
    principled(n, out, Base_Color=n.mix(line, cream, rgb('#3a332d')), Roughness=1.0, Sheen_Weight=0.3, Normal=n.bump(fuzz, 0.9, 0.012))
    return m


def glass(name, tint=(0.93, 0.97, 0.95)):
    """Architectural glass: transparent with a Fresnel reflection, so light passes without caustic noise."""
    m, n, out = new(name)
    fr = n('ShaderNodeFresnel', {'IOR': 1.45}).outputs[0]
    lp = n('ShaderNodeLightPath').outputs
    fac = n.math('MULTIPLY', fr, n.math('MAXIMUM', lp['Is Camera Ray'], lp['Is Glossy Ray']))
    mix = n('ShaderNodeMixShader', {0: fac, 1: n('ShaderNodeBsdfTransparent', {'Color': rgb(tint)}).outputs[0],
                                    2: n('ShaderNodeBsdfGlossy', {'Roughness': 0.0}).outputs[0]})
    n.set(out, mix.outputs[0])
    return m


def water(name):
    """Pool water: clear with a rippled surface; the pool lining gives the colour."""
    m, n, out = new(name)
    co = n('ShaderNodeNewGeometry').outputs['Position']
    nrm = n.bump(n.noise(co, 2.6, 3, 0.5, 0.6), 0.35, 0.03)
    fr = n('ShaderNodeFresnel', {'IOR': 1.33, 'Normal': nrm}).outputs[0]
    mix = n('ShaderNodeMixShader', {0: fr, 1: n('ShaderNodeBsdfRefraction', {'Color': rgb((0.9, 0.99, 0.99)), 'IOR': 1.33, 'Roughness': 0.0, 'Normal': nrm}).outputs[0],
                                    2: n('ShaderNodeBsdfGlossy', {'Roughness': 0.0, 'Normal': nrm}).outputs[0]})
    lp = n('ShaderNodeLightPath').outputs['Is Shadow Ray']
    n.set(out, n('ShaderNodeMixShader', {0: lp, 1: mix.outputs[0], 2: n('ShaderNodeBsdfTransparent', {'Color': rgb((0.8, 0.95, 0.95))}).outputs[0]}).outputs[0])
    return m


def leaf(name, a, b, translucent=0.35):
    m, n, out = new(name)
    r = n('ShaderNodeNewGeometry').outputs['Random Per Island']
    col = n.ramp(r, [(0.0, a), (1.0, b)])
    bsdf = n('ShaderNodeBsdfPrincipled', {'Base Color': col, 'Roughness': 0.55}).outputs[0]
    n.set(out, n('ShaderNodeMixShader', {0: translucent, 1: bsdf, 2: n('ShaderNodeBsdfTranslucent', {'Color': col}).outputs[0]}).outputs[0])
    return m


def emit(name, color, strength):
    m, n, out = new(name)
    n.set(out, n('ShaderNodeEmission', {'Color': rgb(color), 'Strength': strength}).outputs[0])
    return m


def flames(name):
    m, n, out = new(name)
    x, y, z = n('ShaderNodeSeparateXYZ', {0: n('ShaderNodeNewGeometry').outputs['Position']}).outputs
    v = n('ShaderNodeCombineXYZ', {0: 0.0, 1: n.math('MULTIPLY', y, 11.0), 2: n.math('MULTIPLY', z, 5.0)}).outputs[0]
    # The stove window spans z = 1.02 to 1.38: hot at the logs, dark at the top
    heat = n.math('SUBTRACT', n.math('ADD', n.noise(v, 1.0, 4, 0.6, 1.5), 0.42), n.math('MULTIPLY', n.math('SUBTRACT', z, 1.02), 1.9))
    col = n.ramp(heat, [(0.3, (0.012, 0.004, 0.002)), (0.5, (0.6, 0.06, 0.006)), (0.68, (1.0, 0.32, 0.05)), (0.85, (1.0, 0.7, 0.3))])
    n.set(out, n('ShaderNodeEmission', {'Color': col, 'Strength': 4.0}).outputs[0])
    return m


def ground(name, haze):
    """Dry ochre earth with stones and thin grass, fading into the haze with distance."""
    m, n, out = new(name)
    g = n('ShaderNodeNewGeometry').outputs['Position']
    big, mid, fine = n.noise(g, 0.05, 5), n.noise(g, 0.7, 8, 0.7), n.noise(g, 20, 8, 0.75)
    soil = n.ramp(mid, [(0.3, '#8d6c4b'), (0.7, '#b8966d')])
    soil = n.mix(n.math('MULTIPLY', fine, 0.55), soil, rgb('#d9c3a2'))
    dry = n.ramp(fine, [(0.3, '#867a50'), (0.7, '#b5a878')])
    cover = n.ramp(n.math('ADD', n.math('MULTIPLY', big, 0.7), n.math('MULTIPLY', mid, 0.35)), [(0.47, (0, 0, 0)), (0.6, (1, 1, 1))])
    col = n.mix(cover, soil, dry)
    peb = n('ShaderNodeTexVoronoi', {'Vector': g, 'Scale': 60.0}).outputs['Distance']
    h = n.math('ADD', n.math('MULTIPLY', fine, 1.0), n.math('MULTIPLY', n.math('SUBTRACT', 0.4, peb), 0.6))
    bsdf = n('ShaderNodeBsdfPrincipled', {'Base Color': col, 'Roughness': 1.0, 'Specular IOR Level': 0.1, 'Normal': n.bump(h, 0.45, 0.015)}).outputs[0]
    n.set(out, with_haze(n, bsdf, haze))
    return m


def with_haze(n, shader, haze, reach=1100.0):
    d = n('ShaderNodeCameraData').outputs['View Distance']
    fac = n.math('SUBTRACT', 1.0, n.math('EXPONENT', n.math('DIVIDE', d, -reach)))
    fac = n.math('MULTIPLY', fac, n('ShaderNodeLightPath').outputs['Is Camera Ray'])
    return n('ShaderNodeMixShader', {0: fac, 1: shader, 2: n('ShaderNodeEmission', {'Color': rgb(haze[0]), 'Strength': haze[1]}).outputs[0]}).outputs[0]


def gravel(name):
    m, n, out = new(name)
    g = n('ShaderNodeNewGeometry').outputs['Position']
    v = n('ShaderNodeTexVoronoi', {'Vector': g, 'Scale': 38.0})
    s = n('ShaderNodeSeparateColor', {0: v.outputs['Color']}).outputs[0]
    principled(n, out, Base_Color=n.ramp(s, [(0.0, '#8f8371'), (0.5, '#c4b69e'), (1.0, '#e0d6c3')]), Roughness=0.9,
               Normal=n.bump(n.math('SUBTRACT', 0.5, v.outputs['Distance']), 0.9, 0.02))
    return m


def library():
    haze = ('#c9d3da', 0.75)
    return {
        'floor': wood('floor', '#97795a', '#cdaf88', 0.42, 1.1, 0.1, 0.12, 0.3),
        'lining': wood('lining', '#d2bc9c', '#eee0c8', 0.55, 1.0, 0.1, 0.0, 0.22),
        'beam': wood('beam', '#b98f5f', '#deb988', 0.5, 1.1, 0.12, 0.0, 0.18),
        'deck': wood('deck', '#6d5138', '#a68360', 0.7, 1.1, 0.25, 0.0, 0.35),
        'cladding': wood('cladding', '#6b4a30', '#a87b50', 0.65, 1.2, 0.25, 0.0, 0.4),
        'oak': wood('oak', '#94703f', '#cfa873', 0.4, 1.0, 0.08, 0.15, 0.15),
        'walnut': wood('walnut', '#3b2416', '#6f482c', 0.38, 1.0, 0.08, 0.2, 0.2),
        'roof': plain('roof', '#2b2c2d', 0.38, 0.75, 0.03, 3),
        'black': plain('black', '#141414', 0.42, 0.6),
        'steel': plain('steel', '#b9b9b6', 0.25, 1.0),
        'brass': plain('brass', '#b08a4a', 0.28, 1.0),
        'plaster': plain('plaster', '#ddd0ba', 0.75, 0, 0.12, 9, 0.06),
        'white': plain('white', '#efeae0', 0.6),
        'worktop': plain('worktop', '#d9d2c4', 0.25, 0, 0.02, 40, 0.12),
        'cabinet': plain('cabinet', '#5f6a58', 0.45),
        'tile': plain('tile', '#4f7a68', 0.12, 0, 0.12, 30, 0.3, Coat_Weight=0.6),
        'terracotta': plain('terracotta', '#b0623c', 0.85, 0, 0.1, 40, 0.12),
        'ceramic': plain('ceramic', '#e7dfd0', 0.35, 0, 0.05, 40),
        'stone': plain('stone', '#a39175', 0.85, 0, 0.5, 14, 0.18),
        'coping': plain('coping', '#d3c5ab', 0.7, 0, 0.15, 25, 0.1),
        'pool': plain('pool', '#a8dcd8', 0.4, 0, 0, 20, 0.12),
        'concrete': plain('concrete', '#a49d92', 0.9, 0, 0.2, 18, 0.1),
        'solar': plain('solar', '#0a1022', 0.1, 0.3, Coat_Weight=1.0),
        'linen': fabric('linen', '#e6dccb'),
        'white_linen': fabric('white_linen', '#f4f0e8', 0.86),
        'sofa': fabric('sofa', '#cbbda6', 0.75),
        'sage': fabric('sage', '#8d8f6c'),
        'rust': fabric('rust', '#a65a34'),
        'charcoal': fabric('charcoal', '#46423d'),
        'jute': fabric('jute', '#b59a6d', 0.55, 160),
        'rug': berber_rug('rug'),
        'glass': glass('glass'),
        'water': water('water'),
        'leaf': leaf('leaf', '#5b6746', '#98a07c'),
        'houseleaf': leaf('houseleaf', '#2f5a2b', '#4f7f3a', 0.2),
        'grass': leaf('grass', '#a3935a', '#cfbf85'),
        'greengrass': leaf('greengrass', '#5f7040', '#93995a'),
        'lavender': leaf('lavender', '#6a5a93', '#9a87bd'),
        'agave': plain('agave', '#7d9384', 0.5, 0, 0, 30, 0.15),
        'bark': plain('bark', '#6d6152', 0.95, 0, 0.9, 25, 0.25),
        'ground': ground('ground', haze),
        'gravel': gravel('gravel'),
        'bulb': emit('bulb', '#ffc98a', 28),
        'fire': flames('fire'),
        'paper': plain('paper', '#d8cfbd', 0.8),
    }
