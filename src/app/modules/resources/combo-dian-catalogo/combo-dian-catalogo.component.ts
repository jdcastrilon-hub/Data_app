import { Component, effect, input, OnInit } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { DianService } from 'src/app/core/services/core/dian.service';
import { DianCatalogoCombo, TipoCatalogoDian } from 'src/app/core/interfaces/Core/DianCatalogoCombo';

// Combo generico "Codigo DIAN": lista los valores de un tipo del catalogo DIAN y deja
// el codigo elegido en el FormControl que le pasa el formulario padre (string o null).
// Con `multiple` el control guarda un string[] (ej. responsabilidades fiscales del cliente).
@Component({
  selector: 'combo-dian-catalogo',
  imports: [MatFormFieldModule, MatSelectModule, ReactiveFormsModule],
  templateUrl: './combo-dian-catalogo.component.html',
  styleUrl: './combo-dian-catalogo.component.scss'
})
export class ComboDianCatalogoComponent<T extends string | string[] | null = string | null> implements OnInit {

  //Parametros de entrada
  tipo = input.required<TipoCatalogoDian>();
  control = input.required<FormControl<T>>();
  multiple = input<boolean>(false);
  etiqueta = input<string>('Código DIAN');
  ayuda = input<string>('');
  opcionview = input<boolean>(false);

  items: DianCatalogoCombo[] = [];

  constructor(private dianService: DianService) {
    // El select no tiene "readonly" real: en modo vista se deshabilita el control.
    effect(() => {
      const control = this.control();
      if (this.opcionview()) {
        control.disable({ emitEvent: false });
      } else {
        control.enable({ emitEvent: false });
      }
    });
  }

  ngOnInit(): void {
    this.dianService.listCatalogoCombo(this.tipo()).subscribe({
      next: (data) => this.items = data,
      error: (err) => console.error('Error cargando el catalogo DIAN', err)
    });
  }
}
