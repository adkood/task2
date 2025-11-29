import { Doubt } from '../entities/doubt.entity'; 
import { Reply } from '../entities/reply.entity'; 
import { CreateDoubtDto } from '../dtos/create-doubt.dto'; 
import { CreateReplyDto } from '../dtos/create-reply.dto'; 
import { HttpError } from '../utils/HttpError'; 
import { AppDataSource } from '../data-source';
import { DoubtSocketHandler } from '../sockets/doubt.socket'; 

const getDoubtRepository = () => AppDataSource.getRepository(Doubt);
const getReplyRepository = () => AppDataSource.getRepository(Reply);

export const getAllDoubts = async () => {
    try {
        const doubtRepo = getDoubtRepository();
        
        const doubts = await doubtRepo.find({
            relations: ['replies'],
            order: {
                createdAt: 'DESC',
                replies: {
                    createdAt: 'ASC'
                }
            }
        });

        return {
            status: "success",
            message: "All doubts fetched successfully",
            data: doubts
        };
    } catch (error) {
        throw new Error("Failed to fetch doubts.");
    }
};

export const getDoubtById = async (id: string) => {
    try {
        const doubtRepo = getDoubtRepository();

        const doubt = await doubtRepo.findOne({
            where: { id },
            relations: ['replies']
        });

        if (!doubt) {
            throw new HttpError(404, 'Doubt not found');
        }

        return {
            status: "success",
            message: `Doubt ${id} fetched successfully`,
            data: doubt
        };
    } catch (error) {
        if (error instanceof HttpError) throw error;
        throw new Error("Failed to fetch doubt."); 
    }
};

export const createDoubt = async (createDoubtDto: CreateDoubtDto) => {
    try {
        const doubtRepo = getDoubtRepository();
        
        if (!createDoubtDto.title || !createDoubtDto.description || !createDoubtDto.subject || !createDoubtDto.createdBy) {
            throw new HttpError(400, 'All fields are required');
        }

        const doubt = doubtRepo.create(createDoubtDto);
        const savedDoubt = await doubtRepo.save(doubt);
        
        DoubtSocketHandler.getInstance().emitDoubtCreated(savedDoubt.id);

        return {
            status: "success",
            message: "Doubt created successfully",
            data: savedDoubt
        };
    } catch (error) {
        if (error instanceof HttpError) throw error;
        throw new Error("Failed to create doubt.");
    }
};

export const addReply = async (doubtId: string, createReplyDto: CreateReplyDto) => {
    try {
        const doubtRepo = getDoubtRepository();
        const replyRepo = getReplyRepository();

        const doubt = await doubtRepo.findOne({
            where: { id: doubtId },
            relations: ['replies']
        });

        if (!doubt) {
            throw new HttpError(404, 'Doubt not found');
        }

        if (doubt.resolved) {
            throw new HttpError(400, 'Cannot reply to a resolved doubt');
        }

        if (!createReplyDto.message || !createReplyDto.repliedBy) {
            throw new HttpError(400, 'Message and repliedBy are required');
        }

        const reply = replyRepo.create({
            ...createReplyDto,
            doubt
        });

        const savedReply = await replyRepo.save(reply);
        
        DoubtSocketHandler.getInstance().emitDoubtReplied(doubtId, savedReply);

        return {
            status: "success",
            message: "Reply added successfully",
            data: savedReply
        };
    } catch (error) {
        if (error instanceof HttpError) throw error;
        throw new Error("Failed to add reply.");
    }
};

export const resolveDoubt = async (doubtId: string, resolvedBy: string) => {
    try {
        const doubtRepo = getDoubtRepository();

        const doubt = await doubtRepo.findOne({
            where: { id: doubtId },
        });

        if (!doubt) {
            throw new HttpError(404, 'Doubt not found');
        }

        if (doubt.resolved) {
            return {
                status: "success",
                message: "Doubt already resolved",
                data: doubt
            };
        }

        doubt.resolved = true;
        const updatedDoubt = await doubtRepo.save(doubt);
        
        return {
            status: "success",
            message: "Doubt resolved and saved successfully",
            data: updatedDoubt
        };
    } catch (error) {
        if (error instanceof HttpError) throw error;
        throw new Error("Failed to resolve and save doubt in DB.");
    }
};

export const initiateResolve = async (doubtId: string, resolvedBy: string) => {
    try {
        const doubtRepo = getDoubtRepository();

        const doubt = await doubtRepo.findOne({
            where: { id: doubtId },
        });

        if (!doubt) {
            throw new HttpError(404, 'Doubt not found');
        }

        if (doubt.resolved) {
            throw new HttpError(400, 'Doubt is already resolved');
        }
        
        DoubtSocketHandler.getInstance().emitDoubtResolved(doubtId, resolvedBy);

        return {
            status: "success",
            message: "Doubt resolution process initiated (5s window)",
            data: doubt 
        };
    } catch (error) {
        if (error instanceof HttpError) throw error;
        throw new Error("Failed to initiate doubt resolution.");
    }
};
