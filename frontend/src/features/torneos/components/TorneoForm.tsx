import { useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  Image,
} from 'react-native';

import { PrimaryButton } from '@/components/sport';

import type {
  Torneo,
  Modalidad,
  TipoDesempate,
} from '@/contracts/pelotaya';

export type DatosFormularioTorneo = Omit<
  Torneo,
  | 'id'
  | 'organizadorId'
  | 'creadoEn'
  | 'estado'
  | 'campeonRegistrationId'
>;

type Props = {
  inicial?: DatosFormularioTorneo;
  textoBoton: string;
  onGuardar: (
    datos: DatosFormularioTorneo
  ) => Promise<void>;
  onCancelar: () => void;
};

function fechaLocal(valor?: string) {
  if (!valor) return '';

  const fecha = new Date(valor);
  const dos = (n: number) =>
    String(n).padStart(2, '0');

  return (
    `${fecha.getFullYear()}-` +
    `${dos(fecha.getMonth() + 1)}-` +
    `${dos(fecha.getDate())} ` +
    `${dos(fecha.getHours())}:` +
    `${dos(fecha.getMinutes())}`
  );
}

function convertirFecha(valor: string) {
  const texto = valor.trim();

  if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(texto)) {
    throw new Error(
      'Usa el formato AAAA-MM-DD HH:mm para las fechas.'
    );
  }

  const fecha = new Date(texto.replace(' ', 'T'));

  if (
    !Number.isFinite(fecha.getTime()) ||
    fechaLocal(fecha.toISOString()) !== texto
  ) {
    throw new Error('La fecha ingresada no es válida.');
  }

  return fecha.toISOString();
}

function Campo({
  label,
  value,
  onChangeText,
  placeholder,
  multiline = false,
  numerico = false,
}: {
  label: string;
  value: string;
  onChangeText: (valor: string) => void;
  placeholder?: string;
  multiline?: boolean;
  numerico?: boolean;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>

      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#94A398"
        multiline={multiline}
        keyboardType={
          numerico ? 'decimal-pad' : 'default'
        }
        style={[
          styles.input,
          multiline && styles.textarea,
        ]}
      />
    </View>
  );
}

function Selector<T extends string | number>({
  label,
  value,
  opciones,
  onChange,
}: {
  label: string;
  value: T;
  opciones: { valor: T; texto: string }[];
  onChange: (valor: T) => void;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>

      <View style={styles.options}>
        {opciones.map((opcion) => (
          <Pressable
            key={String(opcion.valor)}
            onPress={() => onChange(opcion.valor)}
            accessibilityRole="button"
            accessibilityState={{
              selected: value === opcion.valor,
            }}
            style={[
              styles.option,
              value === opcion.valor &&
                styles.optionActive,
            ]}
          >
            <Text
              style={[
                styles.optionText,
                value === opcion.valor &&
                  styles.optionTextActive,
              ]}
            >
              {opcion.texto}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

export default function TorneoForm({
  inicial,
  textoBoton,
  onGuardar,
  onCancelar,
}: Props) {
  const [nombre, setNombre] =
    useState(inicial?.nombre ?? '');

  const [descripcion, setDescripcion] =
    useState(inicial?.descripcion ?? '');

  const [imagenUrl, setImagenUrl] =
    useState(inicial?.imagenUrl ?? '');

  const [modalidad, setModalidad] =
    useState<Modalidad>(inicial?.modalidad ?? 5);

  const [maxEquipos, setMaxEquipos] =
    useState<4 | 8 | 16 | 32>(
      inicial?.maxEquipos ?? 8
    );

  const [maxSuplentes, setMaxSuplentes] =
    useState(String(inicial?.maxSuplentes ?? 3));

  const [duracion, setDuracion] =
    useState(String(inicial?.duracionMinutos ?? 40));

  const [desempate, setDesempate] =
    useState<TipoDesempate>(
      inicial?.reglaDesempate ?? 'penales'
    );

  const [distrito, setDistrito] =
    useState(inicial?.distrito ?? '');

  const [direccion, setDireccion] =
    useState(inicial?.direccion ?? '');

  const [latitud, setLatitud] = useState(
    inicial?.latitud != null
      ? String(inicial.latitud)
      : ''
  );

  const [longitud, setLongitud] = useState(
    inicial?.longitud != null
      ? String(inicial.longitud)
      : ''
  );

  const [precio, setPrecio] =
    useState(String(inicial?.precioInscripcion ?? 0));

  const [premio, setPremio] =
    useState(inicial?.premio ?? '');

  const [reglamento, setReglamento] =
    useState(inicial?.reglamento ?? '');

  const [inicio, setInicio] = useState(
    fechaLocal(inicial?.fechaInicio)
  );

  const [cierre, setCierre] = useState(
    fechaLocal(inicial?.cierreInscripciones)
  );

  const [ocupado, setOcupado] = useState(false);
  const [errorImagen, setErrorImagen] = useState(false);
  const [error, setError] = useState('');

  const bloqueo = useRef(false);

  async function guardar() {
    if (bloqueo.current) return;

    setError('');
    bloqueo.current = true;
    setOcupado(true);

    try {
      if (nombre.trim().length < 3) {
        throw new Error(
          'Ingresa un nombre de al menos 3 caracteres.'
        );
      }

      if (descripcion.trim().length < 10) {
        throw new Error(
          'Ingresa una descripción de al menos 10 caracteres.'
        );
      }

      if (!distrito.trim() || !direccion.trim()) {
        throw new Error(
          'Completa el distrito y la dirección.'
        );
      }

      if (!reglamento.trim()) {
        throw new Error(
          'Ingresa el reglamento del torneo.'
        );
      }

      if (
        !maxSuplentes.trim() ||
        !duracion.trim() ||
        !precio.trim()
      ) {
        throw new Error(
          'Completa los campos numéricos.'
        );
      }

      const suplentes = Number(maxSuplentes);
      const minutos = Number(duracion);
      const monto = Number(precio.replace(',', '.'));

      if (
        !Number.isInteger(suplentes) ||
        suplentes < 0
      ) {
        throw new Error(
          'La cantidad de suplentes no es válida.'
        );
      }

      if (
        !Number.isInteger(minutos) ||
        minutos <= 0
      ) {
        throw new Error(
          'La duración debe ser un entero positivo.'
        );
      }

      if (!Number.isFinite(monto) || monto < 0) {
        throw new Error(
          'El precio de inscripción no es válido.'
        );
      }

      const fechaInicio = convertirFecha(inicio);
      const cierreInscripciones =
        convertirFecha(cierre);

      if (
        new Date(cierreInscripciones).getTime() >=
        new Date(fechaInicio).getTime()
      ) {
        throw new Error(
          'Las inscripciones deben cerrar antes del torneo.'
        );
      }

      if (
        new Date(cierreInscripciones).getTime() <=
        Date.now()
      ) {
        throw new Error(
          'La fecha de cierre debe ser futura.'
        );
      }

      if (
        Boolean(latitud.trim()) !==
        Boolean(longitud.trim())
      ) {
        throw new Error(
          'Completa ambas coordenadas o déjalas vacías.'
        );
      }

      const lat = latitud.trim()
        ? Number(latitud.replace(',', '.'))
        : null;

      const lng = longitud.trim()
        ? Number(longitud.replace(',', '.'))
        : null;

      if (
        lat !== null &&
        (!Number.isFinite(lat) || Math.abs(lat) > 90)
      ) {
        throw new Error('La latitud no es válida.');
      }

      if (
        lng !== null &&
        (!Number.isFinite(lng) || Math.abs(lng) > 180)
      ) {
        throw new Error('La longitud no es válida.');
      }

      const url = imagenUrl.trim() || null;

      if (url && !/^https?:\/\/\S+$/i.test(url)) {
        throw new Error(
          'Ingresa una URL de imagen válida.'
        );
      }

      await onGuardar({
        nombre: nombre.trim(),
        descripcion: descripcion.trim(),
        imagenUrl: url,
        modalidad,
        formato: 'eliminacion_directa',
        maxEquipos,
        maxSuplentes: suplentes,
        duracionMinutos: minutos,
        reglaDesempate: desempate,
        distrito: distrito.trim(),
        direccion: direccion.trim(),
        latitud: lat,
        longitud: lng,
        precioInscripcion: monto,
        premio: premio.trim(),
        reglamento: reglamento.trim(),
        fechaInicio,
        cierreInscripciones,
      });
    } catch (e: unknown) {
      setError(
        e instanceof Error
          ? e.message
          : 'No se pudo guardar el torneo.'
      );
    } finally {
      bloqueo.current = false;
      setOcupado(false);
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.section}>
        <Text style={styles.step}>01 · IDENTIDAD</Text>

        <Text style={styles.heading}>
          Información general
        </Text>

        <View style={styles.banner}>
          {imagenUrl.trim() && !errorImagen ? (
            <Image
              source={{ uri: imagenUrl.trim() }}
              style={styles.image}
              onError={() => setErrorImagen(true)}
            />
          ) : (
            <Text style={styles.trophy}>🏆</Text>
          )}
        </View>

        <Campo
          label="Nombre del torneo *"
          value={nombre}
          onChangeText={setNombre}
          placeholder="Ej. Copa Lima Sur"
        />

        <Campo
          label="Descripción *"
          value={descripcion}
          onChangeText={setDescripcion}
          placeholder="Describe tu competición"
          multiline
        />

        <Campo
          label="URL de imagen (opcional)"
          value={imagenUrl}
          onChangeText={(valor) => {
            setImagenUrl(valor);
            setErrorImagen(false);
          }}
          placeholder="https://..."
        />
      </View>

      <View style={styles.section}>
        <Text style={styles.step}>
          02 · COMPETICIÓN
        </Text>

        <Text style={styles.heading}>
          Configuración deportiva
        </Text>

        <Selector<Modalidad>
          label="Modalidad"
          value={modalidad}
          onChange={setModalidad}
          opciones={[
            { valor: 5, texto: 'Fútbol 5' },
            { valor: 7, texto: 'Fútbol 7' },
          ]}
        />

        <Text style={styles.label}>Formato</Text>

        <View style={styles.fixed}>
          <Text style={styles.green}>
            Eliminación directa
          </Text>
        </View>

        <Selector<4 | 8 | 16 | 32>
          label="Cantidad máxima de equipos"
          value={maxEquipos}
          onChange={setMaxEquipos}
          opciones={[
            { valor: 4, texto: '4' },
            { valor: 8, texto: '8' },
            { valor: 16, texto: '16' },
            { valor: 32, texto: '32' },
          ]}
        />

        <Campo
          label="Máximo de suplentes"
          value={maxSuplentes}
          onChangeText={setMaxSuplentes}
          numerico
        />

        <Campo
          label="Duración del partido (minutos)"
          value={duracion}
          onChangeText={setDuracion}
          numerico
        />

        <Selector<TipoDesempate>
          label="Regla de desempate"
          value={desempate}
          onChange={setDesempate}
          opciones={[
            { valor: 'penales', texto: 'Penales' },
            {
              valor: 'tiempo_extra',
              texto: 'Tiempo extra',
            },
            {
              valor: 'gol_de_oro',
              texto: 'Gol de oro',
            },
          ]}
        />

        <View style={styles.fixed}>
          <Text style={styles.green}>
            {modalidad} titulares por equipo
          </Text>

          <Text style={styles.muted}>
            {maxEquipos - 1} partidos para definir
            al campeón.
          </Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.step}>03 · UBICACIÓN</Text>

        <Text style={styles.heading}>
          Lugar del torneo
        </Text>

        <Campo
          label="Distrito *"
          value={distrito}
          onChangeText={setDistrito}
          placeholder="Ej. Pachacámac"
        />

        <Campo
          label="Dirección *"
          value={direccion}
          onChangeText={setDireccion}
          placeholder="Nombre y dirección de la cancha"
        />

        <Campo
          label="Latitud (opcional)"
          value={latitud}
          onChangeText={setLatitud}
          placeholder="-12.0000"
        />

        <Campo
          label="Longitud (opcional)"
          value={longitud}
          onChangeText={setLongitud}
          placeholder="-76.0000"
        />
      </View>

      <View style={styles.section}>
        <Text style={styles.step}>04 · CALENDARIO</Text>

        <Text style={styles.heading}>
          Fechas importantes
        </Text>

        <Campo
          label="Inicio del torneo *"
          value={inicio}
          onChangeText={setInicio}
          placeholder="AAAA-MM-DD HH:mm"
        />

        <Campo
          label="Cierre de inscripciones *"
          value={cierre}
          onChangeText={setCierre}
          placeholder="AAAA-MM-DD HH:mm"
        />

        <Text style={styles.muted}>
          Utiliza la hora local y el formato de
          24 horas. Ejemplo: 2026-12-20 10:00.
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.step}>
          05 · INSCRIPCIÓN Y PREMIOS
        </Text>

        <Text style={styles.heading}>
          Información económica
        </Text>

        <Campo
          label="Precio por equipo (S/)"
          value={precio}
          onChangeText={setPrecio}
          numerico
        />

        <Text style={styles.muted}>
          Ingresa 0 si la inscripción es gratuita.
          PelotaYa no realiza cobros.
        </Text>

        <Campo
          label="Premios"
          value={premio}
          onChangeText={setPremio}
          placeholder="Ej. S/ 1,000 + trofeo"
          multiline
        />
      </View>

      <View style={styles.section}>
        <Text style={styles.step}>06 · REGLAMENTO</Text>

        <Text style={styles.heading}>
          Reglas del torneo
        </Text>

        <Campo
          label="Reglamento *"
          value={reglamento}
          onChangeText={setReglamento}
          placeholder="Especifica las reglas de participación..."
          multiline
        />
      </View>

      {!!error && (
        <View style={styles.errorBox}>
          <Text
            accessibilityRole="alert"
            style={styles.error}
          >
            {error}
          </Text>
        </View>
      )}

      <PrimaryButton
        label={ocupado ? 'Guardando...' : textoBoton}
        disabled={ocupado}
        onPress={() => void guardar()}
      />

      <PrimaryButton
        label="Cancelar"
        variant="secondary"
        disabled={ocupado}
        onPress={onCancelar}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 18,
  },
  section: {
    backgroundColor: '#19231B',
    borderWidth: 1,
    borderColor: '#304032',
    borderRadius: 20,
    padding: 18,
    gap: 16,
  },
  step: {
    color: '#A3E635',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
  },
  heading: {
    color: '#FFFFFF',
    fontSize: 21,
    fontWeight: '800',
  },
  field: {
    gap: 8,
  },
  label: {
    color: '#D5DFD7',
    fontSize: 14,
    fontWeight: '600',
  },
  input: {
    color: '#FFFFFF',
    backgroundColor: '#101510',
    borderWidth: 1,
    borderColor: '#304032',
    borderRadius: 12,
    padding: 14,
    fontSize: 15,
  },
  textarea: {
    minHeight: 110,
    textAlignVertical: 'top',
  },
  options: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  option: {
    flexGrow: 1,
    borderWidth: 1,
    borderColor: '#304032',
    backgroundColor: '#101510',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
  },
  optionActive: {
    backgroundColor: '#A3E635',
    borderColor: '#A3E635',
  },
  optionText: {
    color: '#94A398',
    fontWeight: '700',
  },
  optionTextActive: {
    color: '#101510',
  },
  fixed: {
    backgroundColor: '#263D20',
    borderRadius: 12,
    padding: 14,
    gap: 6,
  },
  green: {
    color: '#A3E635',
    fontWeight: '800',
  },
  muted: {
    color: '#94A398',
    fontSize: 13,
    lineHeight: 20,
  },
  banner: {
    height: 160,
    borderRadius: 16,
    backgroundColor: '#263D20',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  trophy: {
    fontSize: 65,
  },
  errorBox: {
    backgroundColor: '#301D1D',
    borderRadius: 12,
    padding: 16,
  },
  error: {
    color: '#F87171',
    lineHeight: 22,
  },
});