import { MovieStatus } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/app-error.js';
import { parsePagination } from '../utils/parsers.js';
import { makeCode, slugify } from '../utils/string.js';

//tạo hoặc cập nhật phim từ payload, dùng chung cho create và update
const buildMovieData = (payload, existingMovie = null) => {
  const status = payload.status ? String(payload.status).toUpperCase() : existingMovie?.status;
  if (status && !Object.values(MovieStatus).includes(status)) {
    throw new AppError(400, 'status is invalid');
  }

  const data = {
    code: payload.code || existingMovie?.code || makeCode('MOV', payload.title),
    title: payload.title ?? existingMovie?.title,
    slug: payload.slug || existingMovie?.slug || slugify(payload.title),
    synopsis: payload.synopsis ?? existingMovie?.synopsis ?? null,
    ageRating: payload.ageRating ?? existingMovie?.ageRating ?? null,
    posterUrl: payload.posterUrl ?? existingMovie?.posterUrl ?? null,
    trailerUrl: payload.trailerUrl ?? existingMovie?.trailerUrl ?? null,
    language: payload.language ?? existingMovie?.language ?? null,
    subtitleLanguage: payload.subtitleLanguage ?? existingMovie?.subtitleLanguage ?? null,
    releaseDate: payload.releaseDate ? new Date(payload.releaseDate) : existingMovie?.releaseDate ?? null,
    endDate: payload.endDate ? new Date(payload.endDate) : existingMovie?.endDate ?? null,
    status: status || MovieStatus.DRAFT,
    director: payload.director ?? existingMovie?.director ?? null,
    actors: payload.actors ?? existingMovie?.actors ?? null,
    genres: Array.isArray(payload.genres) ? payload.genres : (existingMovie?.genres ?? []),
  };

  if (payload.durationMinutes !== undefined) {
    data.durationMinutes = Number(payload.durationMinutes);
  } else if (existingMovie?.durationMinutes !== undefined) {
    data.durationMinutes = existingMovie.durationMinutes;
  }

  return data;
};

export const adminMovieService = {
  async listMovies(query) {
    const { page, limit, skip } = parsePagination(query);
    const where = {};

    if (query.keyword) {
      where.OR = [
        { title: { contains: query.keyword, mode: 'insensitive' } },
        { code: { contains: query.keyword, mode: 'insensitive' } },
      ];
    }

    if (query.status && Object.values(MovieStatus).includes(query.status.toUpperCase())) {
      where.status = query.status.toUpperCase();
    }

    const [items, total] = await Promise.all([
      prisma.movie.findMany({ 
        where, 
        skip, 
        take: limit, 
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          title: true,
          code: true,
          status: true,
          durationMinutes: true,
          releaseDate: true,
          posterUrl: true,
          trailerUrl: true,
          synopsis: true,
          director: true,
          actors: true,
          genres: true,
          ageRating: true,
          endDate: true,
          language: true,
          subtitleLanguage: true
        }
      }),
      prisma.movie.count({ where }),
    ]);

    return { items, pagination: { page, limit, total } };
  },

  async getMovieById(movieId) {
    const movie = await prisma.movie.findUnique({
      where: { id: movieId },
      include: {
        schedules: {
          include: { room: { include: { cinema: true } } },
        },
      },
    });

    if (!movie) {
      throw new AppError(404, 'Movie not found');
    }

    console.log(`[DEBUG-ADMIN-GET] DB Raw:`, { title: movie?.title, director: movie?.director, genres: movie?.genres });
    return movie;
  },

  async createMovie(payload) {
    if (!payload.title || payload.durationMinutes === undefined) {
      throw new AppError(400, 'title and durationMinutes are required');
    }

    return prisma.movie.create({ data: buildMovieData(payload) });
  },

  async updateMovie(movieId, payload) {
    const existingMovie = await this.getMovieById(movieId);
    return prisma.movie.update({ where: { id: movieId }, data: buildMovieData(payload, existingMovie) });
  },

  async deleteMovie(movieId) {
    const movie = await this.getMovieById(movieId);
    
    // Kiểm tra xem phim đã có lịch chiếu hay chưa
    const scheduleCount = await prisma.schedule.count({
      where: { movieId }
    });

    if (scheduleCount > 0) {
      throw new AppError(400, `Không thể xóa phim này vì đã có ${scheduleCount} lịch chiếu liên quan. Vui lòng xóa lịch chiếu hoặc chuyển trạng thái phim sang 'Ngừng chiếu' thay vì xóa.`);
    }

    await prisma.movie.delete({ where: { id: movieId } });
    return { id: movieId };
  },
};
