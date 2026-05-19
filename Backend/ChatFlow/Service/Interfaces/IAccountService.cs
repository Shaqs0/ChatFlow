using ChatFlow.Models.Response;

namespace ChatFlow.Service.Interfaces;

public interface IAccountService
{
    Task<BaseResponse<string, string>> UpdateNumberPhone(string accessToken, string phoneNumber);
    Task<BaseResponse<string, string>> UpdatePassword(string accessToken, string oldPassword, string newPassword, string userIpAddress);
    Task<BaseResponse<string, RevokeSession>> ExitTheSession(string accessToken);
    Task<BaseResponse<string, string>> DeleteAccount(string accessToken, string password, string userIpAddress);
}
