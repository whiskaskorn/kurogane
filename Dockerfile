# Сайт вместе с сервером в одном образе:
#   docker build -t kurogane .
#   docker run -p 8080:8080 -v kurogane:/data kurogane

# 1. Постеры из AniList и гравюры из них. Пересобираются, только когда меняется каталог
FROM ubuntu:24.04 AS posters
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates curl nodejs python3-numpy python3-pil
WORKDIR /src
COPY art/engrave.py art/engrave_photo.py art/
COPY tools/fetch-media.mjs tools/make-media.py tools/
COPY site/data/catalog.json site/data/
RUN node tools/fetch-media.mjs && python3 tools/make-media.py && rm site/img/a/*.src site/img/a/*.bsrc

# 2. Сервер. ReadyToRun переводит код в машинный заранее: с десятой долей процессора сайт просыпается за 17 секунд, а не за 26
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
ARG TARGETARCH
WORKDIR /src
COPY server/Kurogane/Kurogane.csproj .
RUN dotnet restore -a $TARGETARCH -p:PublishReadyToRun=true
COPY server/Kurogane .
RUN dotnet publish -c Release -a $TARGETARCH --self-contained false --no-restore -p:PublishReadyToRun=true -o /app

# 3. Только то, что нужно для работы
FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY --from=build /app .
COPY site wwwroot
COPY --from=posters /src/site wwwroot
# База в файле лежит в /data: эту папку нужно хранить между запусками. Права администратора серверу не нужны
RUN mkdir /data && chown $APP_UID /data
USER $APP_UID
ENV ConnectionStrings__Default="Data Source=/data/kurogane.db" \
    ASPNETCORE_FORWARDEDHEADERS_ENABLED=true \
    PORT=8080
EXPOSE 8080
# Хостинги сами решают, на каком порту ждать сайт, и передают его в PORT
ENTRYPOINT ["sh", "-c", "ASPNETCORE_HTTP_PORTS=$PORT exec dotnet Kurogane.dll"]
