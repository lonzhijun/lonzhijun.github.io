"""Build the six original inventory display glyphs, on a 100-unit drawing grid."""
from pathlib import Path
from fontTools.svgLib.path import parse_path
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib.tables._g_l_y_f import flagOverlapSimple

root = Path(__file__).resolve().parents[1]
glyphs = {'.notdef': TTGlyphPen(None).glyph()}
cmap = {}

def draw(char, *shapes):
    pen = TTGlyphPen(None)
    for points in shapes:
        if isinstance(points, str):
            parse_path(points, TransformPen(pen, (10,0,0,-10,0,880)))
            continue
        # Keep overlapping strokes winding alike.
        if sum(x*v-y*u for (x,y),(u,v) in zip(points,points[1:]+points[:1])) < 0:
            points = points[::-1]
        for i,(x,y) in enumerate(points):
            (pen.lineTo if i else pen.moveTo)((round(x*10),round(880-y*10)))
        pen.closePath()
    name = f'uni{ord(char):04X}'
    cmap[ord(char)] = name
    glyphs[name] = pen.glyph()
    glyphs[name].flags[0] |= flagOverlapSimple

def h(x,y,end,w=10):
    return [(x,y),(end,y),(end,y+w),(x,y+w)]

def v(x,y,end,w=11):
    return h(x,y,x+w,end-y)

def dot(x,y,r=7):
    from math import cos, sin, tau
    return [(x+r*cos(i*tau/40),y+r*sin(i*tau/40)) for i in range(40)]

draw('库', dot(54,6,6), h(13,16,96), [(13,16),(24,16),(24,65),(14,98),(3,95),(13,63)],
     h(29,35,93,9), [(48,25),(60,25),(43,55),(91,55),(91,64),(29,64)],
     v(59,48,98), h(25,73,97))
draw('存', h(4,15,96), [(41,1),(54,1),(31,42),(5,68),(5,52),(22,35)],
     v(19,39,98), h(42,35,91),
     [(91,35),(91,45),(72,63),(72,98),(51,98),(51,88),(61,88),(61,57),(76,44)],
     h(35,62,97))
draw('查', v(45,2,42), h(5,13,96),
     [(38,20),(54,20),(7,51),(2,43)],[(46,20),(62,20),(99,43),(94,51)],
     h(19,47,82,8),v(19,47,83,10),v(72,47,83,10),h(24,61,75,8),h(19,75,82,8),h(6,89,95,9))
draw('询',dot(18,13,7),h(3,34,25),[(14,34),(25,34),(25,77),(35,70),(35,82),(14,97)],
     [(46,1),(58,1),(38,42),(28,37)],h(43,15,95),
     [(84,15),(95,15),(95,98),(69,98),(69,88),(84,88)],
     h(39,36,75,9),h(39,54,75,8),h(39,71,75,9),v(39,36,80,9),v(66,36,80,9))
draw('系',[(13,10),(87,2),(87,12),(13,20)],
     [(38,15),(52,15),(34,33),(64,30),(55,40),(10,44)],
     [(73,18),(81,25),(38,53),(81,50),(87,60),(6,65)],
     [(70,42),(79,37),(97,63),(88,69)],
     [(45,59),(56,59),(56,98),(33,98),(33,88),(45,88)],
     [(26,67),(35,73),(11,96),(3,89)],[(67,74),(75,67),(98,88),(90,96)])
draw('统',[(23,2),(34,2),(16,35),(31,33),(26,43),(1,46)],
     [(31,23),(40,28),(18,60),(36,56),(36,67),(0,74)],
     [(3,86),(36,76),(36,87),(3,97)],
     dot(66,6,6),h(39,16,97),
     [(57,23),(70,23),(55,43),(86,40),(91,50),(36,54)],
     [(74,34),(83,29),(99,53),(90,58)],
     [(49,52),(60,52),(60,70),(44,99),(34,94),(49,67)],
     [(69,51),(80,51),(80,87),(88,87),(88,75),(98,75),(98,97),(69,97)])

def export(family, file):
    fb = FontBuilder(1000,isTTF=True)
    fb.setupGlyphOrder(list(glyphs))
    fb.setupCharacterMap(cmap)
    fb.setupGlyf(glyphs)
    fb.setupHorizontalMetrics({k:(1000,getattr(g,'xMin',0)) for k,g in glyphs.items()})
    fb.setupHorizontalHeader(ascent=880,descent=-120)
    fb.setupNameTable(dict(familyName=family,styleName='Bold',psName=family.replace(' ', '')+'-Bold',fullName=family+' Bold'))
    fb.setupOS2(sTypoAscender=880,sTypoDescender=-120,usWinAscent=880,usWinDescent=120,usWeightClass=700)
    fb.setupPost()
    fb.font.flavor='woff2'
    fb.save(root/f'assets/fonts/{file}.woff2')
    paths=[]
    for i,name in enumerate(cmap.values()):
        out=SVGPathPen(None)
        glyphs[name].draw(TransformPen(out,(1,0,0,-1,1050*i,880)),fb.font['glyf'])
        paths.append(f'  <path d="{out.getCommands()}"/>')
    (root/f'assets/{file}.svg').write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 6250 1000" fill="#111113">\n'+'\n'.join(paths)+'\n</svg>\n')

export('Inventory Six', 'inventory-six')

# Second drawing. Open curved exits, diagonal cuts, and flat counters.
def cap(x):
    return [(x-9,3),(x+3,0),(x+7,17),(x-5,17)]

def hook(x,y):
    return f'M{x} {y}h12V83q0 14 -14 14h-10V86h7q5 0 5 -5Z'

draw('库',cap(54),h(12,13,96,11),
     'M12 13H24V51Q24 81 12 99L2 92Q12 76 12 50Z',
     h(29,33,93),[(48,23),(61,23),(44,54),(91,54),(91,64),(28,64),(28,57)],
     v(58,47,98,12),h(25,73,97,11))
draw('存',h(4,15,96,11),
     'M40 0L53 3Q40 43 8 66L1 56Q29 35 40 0Z',
     v(17,44,98,12),h(42,34,91,11),
     [(91,45),(71,62),(61,57),(77,43)],hook(60,56),h(34,62,97,11))
draw('查',v(44,1,41,12),h(5,12,95),
     'M36 19H50Q35 39 6 49L2 39Q24 31 36 19Z',
     'M50 19H64Q76 31 98 39L94 49Q65 39 50 19Z',
     h(18,45,82,9),v(18,45,82),v(71,45,82),h(24,59,75,9),h(18,73,82,9),h(5,88,95,10))
draw('询',[(8,9),(16,1),(31,16),(23,24)],h(3,33,26,11),
     [(14,33),(26,33),(26,76),(34,71),(34,84),(14,97)],
     [(46,0),(58,4),(38,42),(28,36)],h(44,14,95,11),hook(83,14),
     h(39,34,75,10),h(39,52,75,9),h(39,69,75,10),v(39,34,79,10),v(65,34,79,10))
draw('系',[(10,8),(88,1),(89,12),(11,19)],
     [(36,15),(51,15),(34,32),(63,32),(49,42),(10,42),(10,35)],
     [(74,17),(83,25),(42,52),(83,52),(88,63),(7,63),(7,55)],
     [(70,42),(80,36),(98,61),(88,68)],hook(44,60),
     [(26,67),(35,75),(11,96),(3,87)],[(66,75),(74,67),(97,87),(89,96)])
draw('统',[(22,0),(33,5),(16,33),(31,33),(23,44),(2,44),(2,36)],
     [(30,22),(40,28),(19,59),(35,57),(35,68),(2,72),(2,64)],
     [(2,85),(31,78),(31,89),(4,96)],cap(66),h(39,13,97,11),
     [(57,22),(71,22),(55,42),(85,40),(90,51),(37,54),(37,46)],
     [(73,33),(83,27),(99,53),(89,59)],
     'M49 50H61Q61 88 42 99L35 90Q49 79 49 50Z',
     'M68 49H80V81Q80 86 84 86Q88 86 88 81V75H99V83Q99 97 84 97H82Q68 97 68 83Z')
export('Inventory Arc', 'inventory-arc')
