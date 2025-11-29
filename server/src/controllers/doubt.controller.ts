
import { Request, Response } from 'express';
import { 
    getAllDoubts, 
    createDoubt, 
    addReply, 
    initiateResolve 
} from '../services/doubt.service'; 

import { CreateDoubtDto } from '../dtos/create-doubt.dto';
import { CreateReplyDto } from '../dtos/create-reply.dto';
import { HttpError } from '../utils/HttpError'; 

export const getAllDoubtsController = async (req: Request, res: Response) => {
    try {
        const result = await getAllDoubts(); 
        res.json({
            status: result.status,
            data: result.data
        });
    } catch (error) {
        throw error;
    }
};

export const createDoubtController = async (req: Request, res: Response) => {
    try {
        const createDoubtDto: CreateDoubtDto = req.body;
        const result = await createDoubt(createDoubtDto); 
        res.status(201).json({
            status: result.status,
            data: result.data
        });
    } catch (error) {
        throw error;
    }
};

export const addReplyController = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const createReplyDto: CreateReplyDto = req.body;
        const result = await addReply(id, createReplyDto); 
        
        res.status(201).json({
            status: result.status,
            data: result.data
        });
    } catch (error) {
        throw error;
    }
};

export const resolveDoubtController = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const { resolvedBy } = req.body;
        
        const result = await initiateResolve(id, resolvedBy); 
        
        res.json({
            status: result.status,
            message: result.message,
            data: result.data
        });
    } catch (error) {
        throw error;
    }
};