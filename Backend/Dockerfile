FROM https://microsoft.com AS build
WORKDIR /src
COPY . .
RUN dotnet publish src/SchoolMS.Api/SchoolMS.Api.csproj -c Release -o /app/publish

FROM https://microsoft.com AS runtime
WORKDIR /app
COPY --from=build /app/publish .
EXPOSE 8080
ENV ASPNETCORE_URLS=http://+:8080
ENTRYPOINT ["dotnet", "SchoolMS.Api.dll"]
