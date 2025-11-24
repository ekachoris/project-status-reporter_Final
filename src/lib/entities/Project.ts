import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity('projects')
export class Project {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  name!: string;

  @Column()
  description!: string;

  @Column({ type: 'varchar', nullable: true })
  clickupListId: string | null = null;

  @Column({ type: 'text' })
  searchKeywords!: string;

  @Column({ type: 'text' })
  customPrompt!: string;

  @Column({ type: 'date', nullable: true })
  deadline: Date | null = null;

  @Column({ default: true })
  active!: boolean;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
