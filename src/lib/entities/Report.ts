import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Project } from './Project';

@Entity('reports')
export class Report {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  projectId!: string;

  @Column({ type: 'text' })
  generatedContent!: string;

  @Column({ type: 'text', nullable: true })
  manualEdits: string | null = null;

  @Column({ type: 'boolean', default: false })
  sent!: boolean;

  @Column({ type: 'datetime', nullable: true })
  sentAt: Date | null = null;

  @Column({ type: 'text' })
  clickupData!: string;

  @Column({ type: 'datetime' })
  weekStartDate!: Date;

  @Column({ type: 'datetime' })
  weekEndDate!: Date;

  @CreateDateColumn()
  createdAt!: Date;
}
