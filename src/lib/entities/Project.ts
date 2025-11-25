import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity('projects')
export class Project {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  name!: string;

  @Column({ type: 'text', nullable: true })
  description: string | null = null;

  @Column({ type: 'varchar', nullable: true })
  clickupListId: string | null = null;

  @Column({ type: 'text', nullable: true })
  taskIds: string | null = null;

  @Column({ type: 'varchar', nullable: true })
  jiraProjectKey: string | null = null;

  @Column({ type: 'text', nullable: true })
  jiraIssueKeys: string | null = null;

  @Column({ type: 'text', nullable: true })
  jiraJQL: string | null = null;

  @Column({ type: 'text' })
  searchKeywords!: string;

  @Column({ type: 'text' })
  customPrompt!: string;

  @Column({ type: 'date', nullable: true })
  deadline: Date | null = null;

  @Column({ default: true })
  active!: boolean;

  @Column({ default: true })
  includeInBossReport!: boolean;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
