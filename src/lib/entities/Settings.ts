import { Entity, PrimaryColumn, Column } from 'typeorm';

@Entity('settings')
export class Settings {
  @PrimaryColumn()
  key!: string;

  @Column({ type: 'text' })
  value!: string;
}
