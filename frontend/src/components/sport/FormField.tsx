
import {
  Text,
  Pressable,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import {useState,type ComponentRef} from 'react';
import Ionicons from '@/components/PelotaIcon';
import {
  Controller,
  type Control,
  type FieldValues,
  type Path,
} from 'react-hook-form';

import { SportColors } from '@/theme';
import { PichangaStyles as s } from '@/theme/pichanga-styles';

type ControlledFormFieldProps<T extends FieldValues> = Omit<
  TextInputProps,
  'value' | 'onChangeText' | 'onBlur'
> & {
  label: string;
  name: Path<T>;
  control: Control<T, any, any>;
  inputRef?: React.Ref<ComponentRef<typeof TextInput>>;
};


export function FormField<T extends FieldValues = FieldValues>(
  props: ControlledFormFieldProps<T>,
) {
  const { label, name, control, inputRef, ...inputProps } = props;

  const [visible,setVisible]=useState(false);
  return (
      <Controller
        control={control}
        name={name}
        render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
          <View style={s.field}>
            <Text style={s.label}>{label}</Text>
            <View style={{position:'relative'}}>
            <TextInput
              {...inputProps}
              ref={inputRef}
              accessibilityLabel={label}
              value={value == null ? '' : String(value)}
              onChangeText={onChange}
              onBlur={onBlur}
              placeholderTextColor={SportColors.muted}
              secureTextEntry={!!inputProps.secureTextEntry&&!visible}
              style={[s.input, inputProps.secureTextEntry&&{paddingRight:48}, error ? s.inputError : undefined]}
            />
            {inputProps.secureTextEntry&&<Pressable accessibilityRole="button" accessibilityLabel={visible?'Ocultar contraseña':'Mostrar contraseña'} onPress={()=>setVisible(v=>!v)} style={{position:'absolute',right:8,top:0,bottom:0,width:36,justifyContent:'center',alignItems:'center'}}><Ionicons name={visible?'eye-off-outline':'eye-outline'} color={SportColors.muted} size={20}/></Pressable>}
            </View>
            {error?.message ? (
              <Text accessibilityRole="alert" style={s.errorText}>
                {error.message}
              </Text>
            ) : null}
          </View>
        )}
      />
  );
}
