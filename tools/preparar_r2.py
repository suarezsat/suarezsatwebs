"""Prepara la vista web a partir del montaje R2 y de las alzas del taller.

Los datos de entrada se conservan fuera del repositorio. La geometría debe
corresponder a la revisión de los pivotes de viewer.js.
"""
import argparse
import base64
import gzip
import hashlib
import json
from pathlib import Path
import struct

CUERPO = '49200905b027e210d48e81572a07ecced22d03cb8dcbb5ca60a4c2b23abac754'
ALZAS = 'fab069983ac75658a83f4f5ff6c3cb477a74afc6d04f5ed87f79efb55b780ede'
EXTERIOR = {'GPS_patch', 'GPS_placa_ant', 'GPS_prev', 'Coax_GPS',
            'Soporte_antena', 'Brida_GPS_1', 'Brida_GPS_2'}


def leer(ruta, version):
    datos = ruta.read_bytes()
    if hashlib.sha256(datos).hexdigest() != version:
        raise ValueError(f'{ruta.name} no coincide con la revisión de exposición R2. '
                         'Comprueba los nombres, ejes y piezas antes de actualizar la vista.')
    return datos


def montaje(glb, alzas):
    longitud = struct.unpack_from('<I', glb, 12)[0]
    doc = json.loads(glb[20:20 + longitud])
    bruto = glb[28 + longitud:]
    datos = bytearray()
    tabla = []

    def agregar(contenido, cantidad, tipo):
        datos.extend(bytes(-len(datos) % 4))
        posicion = len(datos)
        datos.extend(contenido)
        return [posicion, cantidad, tipo]

    def atributo(i):
        a = doc['accessors'][i]
        vista = doc['bufferViews'][a['bufferView']]
        inicio = vista.get('byteOffset', 0)
        return agregar(bruto[inicio:inicio + vista['byteLength']], a['count'], a['componentType'])

    for nodo in doc['nodes']:
        if nodo['name'] in EXTERIOR:
            continue
        malla = doc['meshes'][nodo['mesh']]['primitives'][0]
        material = doc['materials'][malla['material']]['pbrMetallicRoughness']
        tabla.append([nodo['name'], nodo['extras']['grupo'], material['baseColorFactor'][:3],
                      atributo(malla['attributes']['POSITION']), atributo(malla['indices'])])

    # Las alzas se suministran cuantizadas en milímetros. Almacenar en metros
    # para compartir unidades con las demás piezas. El visor da el acabado rojo.
    for nombre, pieza in json.loads(alzas)['asm'].items():
        _, _, brazo, estilo, origen, paso, n, _, codificado = pieza
        bloque = base64.b64decode(codificado)
        cuantizados = struct.unpack_from(f'<{n}H', bloque)
        xyz = [(v * paso[i % 3] + origen[i % 3]) / 1000 for i, v in enumerate(cuantizados)]
        color = [(int(estilo[i:i+2], 16) / 255) ** 2.2 for i in (1, 3, 5)]
        if nombre.startswith(('CW_', 'CCW_')):
            tipo = 'prop'
            color = [.014, .055, .092] if nombre.startswith('CW') else [.022, .083, .162]
        elif nombre.startswith('Campana'):
            tipo, color = 'bell', [.65, .18, .035]
        elif nombre.startswith('Fase_'):
            tipo = 'ext'
        else:
            tipo, color = 'riser', [.075, .103, .155]
        vertices = agregar(struct.pack(f'<{n}f', *xyz), n // 3, 5126)
        indices = agregar(bloque[2*n:], len(bloque) // 2 - n, 5123)
        tabla.append([nombre, 'ref-' + tipo, color, vertices, indices, brazo])

    cabecera = json.dumps(tabla, separators=(',', ':')).encode()
    cabecera += b' ' * (-len(cabecera) % 4)
    return gzip.compress(struct.pack('<I', len(cabecera)) + cabecera + datos, 9, mtime=0)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('montaje', type=Path, help='Montaje en seco R2')
    parser.add_argument('alzas', type=Path, help='Conjunto de exposición del taller')
    parser.add_argument('--salida', type=Path,
                        default=Path(__file__).resolve().parents[1] / 'assets/3d/r2.bin')
    args = parser.parse_args()
    resultado = montaje(leer(args.montaje, CUERPO), leer(args.alzas, ALZAS))
    args.salida.write_bytes(resultado)
    print(f'Vista de exposición preparada · {len(resultado)} bytes')
