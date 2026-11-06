export class Persona{
    idPersona ?: number;
    idTipoDoc !: number;
    codigoTitular! : string;
    nombres! : string;
    apellidos! : string;
    nombreCompleto! : string;
    sexo?: string;
    direccion! : string;
    telefono! : string;
    email! : string;
    idCiudad! : number;
    // 'J' juridica / 'N' natural (dato propio; una persona natural puede tener NIT).
    tipoPersona?: string;
    fechaMod! : Date;
}
