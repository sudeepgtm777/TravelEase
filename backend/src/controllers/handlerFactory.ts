import type { RequestHandler, Response } from 'express';
import type { Model, PopulateOptions } from 'mongoose';
import type { ZodType } from 'zod';
import { AppError } from '../utils/appError';
import { listDocuments, type ListOptions } from '../utils/listQuery';

type ById = RequestHandler<{ id: string }>;

const notFound = () => new AppError('No document found with Id!!', 404);

export const sendDocument = (res: Response, data: unknown, statusCode = 200) =>
  res.status(statusCode).json({ status: 'success', data: { data } });

export const sendList = (res: Response, data: unknown[]) =>
  res
    .status(200)
    .json({ status: 'success', results: data.length, data: { data } });

export const getAll =
  <T>(model: Model<T>, options: ListOptions): RequestHandler =>
  async (req, res) => {
    sendList(res, await listDocuments(model, req.query, options));
  };

export const getOne =
  <T>(model: Model<T>, populate?: PopulateOptions): ById =>
  async (req, res) => {
    const query = model.findById(req.params.id);
    if (populate) query.populate(populate);

    const doc = await query;
    if (!doc) throw notFound();
    sendDocument(res, doc);
  };

export const createOne =
  <T>(model: Model<T>, schema: ZodType): RequestHandler =>
  async (req, res) => {
    const doc = new model(schema.parse(req.body ?? {}));
    await doc.save();
    sendDocument(res, doc, 201);
  };

export const updateOne =
  <T>(model: Model<T>, schema: ZodType<object>): ById =>
  async (req, res) => {
    const doc = await model.findById(req.params.id);
    if (!doc) throw notFound();

    doc.set(schema.parse(req.body ?? {}));
    await doc.save({ validateModifiedOnly: true });
    sendDocument(res, doc);
  };

export const deleteOne =
  <T>(model: Model<T>): ById =>
  async (req, res) => {
    const doc = await model.findByIdAndDelete(req.params.id);
    if (!doc) throw notFound();
    res.status(200).json({ status: 'success', data: null });
  };
