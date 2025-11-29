import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, OneToMany } from 'typeorm';
import { Reply } from './reply.entity';

@Entity()
export class Doubt {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  title: string;

  @Column('text')
  description: string;

  @Column({
    type: 'enum',
    enum: ['Maths', 'Science', 'English', 'Social Science']
  })
  subject: "Maths" | "Science" | "English" | "Social Science";

  @Column()
  createdBy: string;

  @OneToMany(() => Reply, reply => reply.doubt, { cascade: true })
  replies: Reply[];

  @Column({ default: false })
  resolved: boolean;

  @CreateDateColumn()
  createdAt: Date;
}