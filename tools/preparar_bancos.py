"""Empaqueta las mallas de exposición de los bancos B10 y B11, sin el dron antiguo.

Uso: python tools/preparar_bancos.py <CAD10> <SuarezSat-B11-XYZ>
Los originales se mantienen fuera del repositorio. El visor monta su propia R4.
"""
import argparse
import gzip
import json
from pathlib import Path
import struct

VARIANTES = {
    'giro': ('RS-B10-Giro', 175.1, 0),
    'mesa': ('TS-B10-Sobremesa', 630.059641745, 270),
    'borde': ('VS-B10-Borde', 200.1, 270),
    'cuerdas': ('ZS-B10-Cuerdas', 76, 3700),
    'xyz': ('NS-XYZ-B10-64', 116, 1070),
    'oblicuo': ('SuarezSat-B11-Oblicuo', 0, None),
    'vertical': ('SuarezSat-B11-Vertical', 0, None),
}


def paquete(ruta, altura, recorrido):
    glb = ruta.read_bytes()
    longitud = struct.unpack_from('<I', glb, 12)[0]
    doc = json.loads(glb[20:20 + longitud])
    bruto = glb[28 + longitud:]
    datos = bytearray()
    tabla = []

    def atributo(i):
        a = doc['accessors'][i]
        vista = doc['bufferViews'][a['bufferView']]
        if vista.get('byteStride') or a.get('sparse'):
            raise ValueError('Se requiere una malla compacta')
        origen = vista.get('byteOffset', 0) + a.get('byteOffset', 0)
        tipo = a['componentType']
        largo = a['count'] * {'VEC3': 3, 'SCALAR': 1}[a['type']] * {5123: 2, 5125: 4, 5126: 4}[tipo]
        datos.extend(bytes(-len(datos) % 4))
        posicion = len(datos)
        datos.extend(bruto[origen:origen + largo])
        return [posicion, a['count'], tipo]

    def agregar(i, centro):
        nodo = doc['nodes'][i]
        if any(campo in nodo for campo in ('matrix', 'rotation', 'scale')):
            raise ValueError('Las transformaciones han cambiado. Revisar los pivotes.')
        xyz = [round(a + 1000*b, 7) for a, b in zip(centro, nodo.get('translation', [0]*3))]
        for hijo in nodo.get('children', []):
            agregar(hijo, xyz)
        if 'mesh' not in nodo:
            return
        # La llave A75 bloquea el cardán. Los bancos se muestran en movimiento.
        if nodo['name'] == 'A75':
            return
        grupo = nodo['extras']['grupo']
        if grupo in ('avion', 'dron'):
            raise ValueError('Utilizar el banco sin dron')
        for malla in doc['meshes'][nodo['mesh']]['primitives']:
            color = doc['materials'][malla['material']]['pbrMetallicRoughness']['baseColorFactor'][:3]
            tabla.append([grupo, xyz, color, atributo(malla['attributes']['POSITION']),
                          atributo(malla['indices'])])

    for raiz in doc['scenes'][doc.get('scene', 0)]['nodes']:
        agregar(raiz, [0]*3)
    if recorrido is not None:
        assert abs(altura - 1000 * doc['nodes'][1]['translation'][1]) < 0.001
        assert {'yaw', 'roll', 'air', 'hub'}.issubset({p[0] for p in tabla})
    meta = json.dumps([altura, recorrido, tabla], separators=(',', ':')).encode()
    meta += b' ' * (-len(meta) % 4)
    return gzip.compress(struct.pack('<I', len(meta)) + meta + datos, compresslevel=8, mtime=0)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('b10', type=Path)
    parser.add_argument('b11', type=Path)
    args = parser.parse_args()
    destino = Path(__file__).resolve().parents[1] / 'assets' / '3d'
    for modo, (nombre, altura, recorrido) in VARIANTES.items():
        carpeta = args.b11 if recorrido is None else args.b10
        ruta, = carpeta.rglob(nombre + '-Banco.glb')
        salida = destino / ('banco-' + modo + '.bin')
        salida.write_bytes(paquete(ruta, altura, recorrido))
        print(salida.name, salida.stat().st_size)
