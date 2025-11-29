import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, ManyToOne } from 'typeorm';
import { Doubt } from './doubt.entity';

@Entity()
export class Reply {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('text')
  message: string;

  @Column()
  repliedBy: string;

  @CreateDateColumn()
  createdAt: Date;

  @ManyToOne(() => Doubt, doubt => doubt.replies, { onDelete: 'CASCADE' })
  doubt: Doubt;
}
