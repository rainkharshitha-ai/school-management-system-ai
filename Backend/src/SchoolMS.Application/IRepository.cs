using System.Linq.Expressions;

namespace SchoolMS.Application;

public interface IRepository<T> where T : class
{
    Task<T?> GetByIdAsync(string id);
    Task<T?> FindOneAsync(Expression<Func<T, bool>> predicate);
    Task<List<T>> GetAllAsync();
    Task<PagedResult<T>> GetPagedAsync(Expression<Func<T, bool>> filter, int page, int pageSize);
    Task AddAsync(T entity);
    Task UpdateAsync(string id, T entity);
    Task DeleteAsync(string id);
}